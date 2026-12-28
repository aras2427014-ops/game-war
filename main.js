import * as THREE from 'three';
import * as S from './shaders.js';
import * as Mo from './models.js';
import {MAP,N,pathX,pathY,base,buildLand,sunHeights,MAPS,setMap,HALF,CZ} from './world.js';
import {GUNS} from './guns.js';
import {JOINTS,SK,bodies,skins,bones,ownArms,viewArms,pose as bend,fallStart,fallPose} from './soldiers.js';
import {net,ev,send,join,leave,newCode,cleanCode,inArtifact} from './net.js';
import {snd,audioOn,setVol,play,windLevel} from './audio.js';

const $=i=>document.getElementById(i),V3=THREE.Vector3,M4=THREE.Matrix4,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const CAP=window.__cap||null,DT=1/60;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('kew.'+k))??d;}catch(e){return d;}},set(k,v){try{localStorage.setItem('kew.'+k,JSON.stringify(v));}catch(e){}}};
const touch=matchMedia('(pointer:coarse)').matches;
let LEVEL=5,quality=CAP?.q??store.get('q',touch?0:1);
const QS=[{tex:512,sh:1024,lk:1.9,fog:[96,54,48],ft:[8,6],msaa:0,pr:1,snow:350},{tex:1024,sh:2048,lk:1.55,fog:[160,90,64],ft:[8,8],msaa:4,pr:1.25,snow:900},{tex:1024,sh:2048,lk:1,fog:[240,135,80],ft:[10,8],msaa:4,pr:2,snow:1500}];
let Q=QS[quality];if(CAP)Q={...Q,tex:CAP.tex||256,msaa:CAP.msaa??0,fog:CAP.fog||Q.fog,ft:CAP.ft||Q.ft};

const canvas=$('c');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});}catch(e){$('load').innerHTML='<p>ئەڤ ئامیرە WebGL2 ناکەت. وەبگەڕەکێ دی یان ئامیرەکێ دی تاقی بکە.</p>';throw e;}
renderer.autoClear=false;renderer.outputColorSpace=THREE.LinearSRGBColorSpace;renderer.info.autoReset=false;
if(!renderer.extensions.has('EXT_color_buffer_float'))renderer.extensions.has('EXT_color_buffer_half_float');

// ---------- shared uniforms ----------
const u=v=>({value:v}),HF=THREE.HalfFloatType,LF=THREE.LinearFilter,NF=THREE.NearestFilter;
const U={uL:u(5),uT:u(0),uSun:u(new V3()),uSunC:u(new V3()),uAmbU:u(new V3()),uAmbD:u(new V3()),uAmbH:u(new V3()),uCam:u(new V3()),uLK:u(1),uSnow:u(1),uGC:u(new V3(1,1,1)),uRC:u(new V3(1,1,1)),uHeight:u(null),uNorm:u(null),uSunH:u(null),uSky:u(null),uTrack:u(null),uTop:u(null),uN3:u(null),uSh:u(null),uShW:u(null),uShM:u(new M4()),uShWM:u(new M4()),uIsW:u(0),uPL:u([0,1,2,3].map(()=>new THREE.Vector4())),uPC:u([0,1,2,3].map(()=>new V3())),uTA:u(null),uTB:u(null),
 uFR:u(new V3()),uFT:u(new THREE.Vector2()),uIVP:u(new M4()),uFwd:u(new V3()),uFog:u(null),uFogI:u(null),uFront:u(200),uFogD:u(0),uPush:u([...Array(10)].map(()=>new THREE.Vector4())),uNF:u(new THREE.Vector2(.1,4000)),uAs:u(new THREE.Vector2()),uDepth:u(null),uDecal:u(null),uBones:u(null),uPeoC:u(null),uPeoN:u(null)};
const mat=(vs,fs,o={},ex={},raw)=>new THREE.ShaderMaterial({vertexShader:(raw?'':S.COMMON)+vs,fragmentShader:(raw?'':'#define FRAG\n'+S.COMMON)+fs,uniforms:{...(raw?{}:U),...ex},...o});
const FOGU=S.FOG_LIB,FR=S.FOG_LIB+S.FOG_READ;
const fsGeo=new THREE.BufferGeometry();fsGeo.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
const fsCam=new THREE.Camera(),fsMesh=new THREE.Mesh(fsGeo,null);fsMesh.frustumCulled=false;const fsScene=new THREE.Scene();fsScene.add(fsMesh);
const pass=(m,rt,layer)=>{fsMesh.material=m;renderer.setRenderTarget(rt,layer);renderer.render(fsScene,fsCam);};
const fsMat=(f,ex,raw,o)=>mat(S.FS_VERT,f,{depthTest:false,depthWrite:false,...o},ex,raw);
const RT=(w,h,o={})=>new THREE.WebGLRenderTarget(w,h,{type:HF,minFilter:LF,magFilter:LF,depthBuffer:false,generateMipmaps:false,...o});
const depthTex=(cmp)=>{const t=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);t.format=THREE.DepthFormat;if(cmp){t.compareFunction=THREE.LessEqualCompare;t.minFilter=t.magFilter=LF;}else t.minFilter=t.magFilter=NF;return t;};

{const r=Mo.rng(5),d=new Uint8Array(32**3*4);for(let i=0;i<d.length;i++)d[i]=r()*256;const t=new THREE.Data3DTexture(d,32,32,32);t.wrapS=t.wrapT=t.wrapR=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=LF;t.generateMipmaps=true;t.needsUpdate=true;U.uN3.value=t;}
U.uDecal.value=Mo.decalTexture();
const shRT=new THREE.WebGLRenderTarget(Q.sh,Q.sh,{depthTexture:depthTex(true)}),shWRT=new THREE.WebGLRenderTarget(1024,1024,{depthTexture:depthTex(true)});U.uSh.value=shRT.depthTexture;U.uShW.value=shWRT.depthTexture;
const topRT=new THREE.WebGLRenderTarget(1024,2048,{depthTexture:depthTex(false)});U.uTop.value=topRT.depthTexture;
const TR=touch?[1024,2048]:[2048,4096];const trackRT=new THREE.WebGLRenderTarget(...TR,{format:THREE.RedFormat,depthBuffer:false,generateMipmaps:false,minFilter:LF});U.uTrack.value=trackRT.texture;

// ---------- sizes ----------
let rtA,rtB,aoRT,bl=[],ups=[],fogA,fogB,W=1,H=1,scale=1;
function setFog(){fogA?.dispose();fogB?.dispose();const f=Q.fog,t=Q.ft;fogA=RT(f[0]*t[0],f[1]*t[1],{minFilter:NF,magFilter:NF});fogB=RT(f[0]*t[0],f[1]*t[1]);U.uFR.value.set(...f);U.uFT.value.set(...t);U.uFog.value=fogA.texture;U.uFogI.value=fogB.texture;U.uLK.value=Q.lk;}
function resize(){const w=CAP?CAP.w:innerWidth,h=CAP?CAP.h:innerHeight;const p=CAP?1:Math.min(devicePixelRatio,Q.pr)*scale;renderer.setPixelRatio(1);renderer.setSize(Math.round(w*p),Math.round(h*p),false);W=canvas.width;H=canvas.height;
 for(const r of[rtA,rtB,aoRT,...bl,...ups])r?.dispose();rtA=RT(W,H,{depthBuffer:true,depthTexture:depthTex(false),samples:Q.msaa});rtB=RT(W,H,{depthBuffer:true,samples:Q.msaa});aoRT=RT(W>>1,H>>1,{type:THREE.UnsignedByteType});bl=[];ups=[];for(let i=1;i<6;i++){bl.push(RT(Math.max(2,W>>i),Math.max(2,H>>i)));ups.push(RT(Math.max(2,W>>i),Math.max(2,H>>i)));}
 U.uDepth.value=rtA.depthTexture;cam.aspect=wcam.aspect=w/h;}

// ---------- scenes ----------
const scene=new THREE.Scene(),wscene=new THREE.Scene(),fx=new THREE.Scene(),cam=new THREE.PerspectiveCamera(72,1,.1,4000),wcam=new THREE.PerspectiveCamera(52,1,.012,6),shCam=new THREE.OrthographicCamera(-45,45,45,-45,1,320),shWCam=new THREE.OrthographicCamera(-.6,.6,.6,-.6,.1,4);shCam.layers.set(1);
for(const s of[scene,wscene,fx])s.matrixWorldAutoUpdate=true;
const objMat=mat(S.OBJ_VERT,S.OBJ_FRAG,{side:THREE.DoubleSide}),treeMat=mat(S.OBJ_VERT,S.OBJ_FRAG,{side:THREE.DoubleSide,defines:{TREE:1}}),depMat=mat(S.OBJ_VERT,S.DEPTH_FRAG,{side:THREE.DoubleSide}),glassMat=mat(S.OBJ_VERT,S.OBJ_FRAG,{side:THREE.DoubleSide,transparent:true,depthWrite:false});
const skyMesh=new THREE.Mesh(fsGeo,fsMat(S.SKY_FRAG,{},false,{depthTest:true,depthFunc:THREE.LessEqualDepth}));skyMesh.frustumCulled=false;skyMesh.renderOrder=99;scene.add(skyMesh);
const realG=[],toyG=[];
const mesh=(b,sc,o={})=>{const m=new THREE.Mesh(b.geo?b.geo():b,o.mat||objMat);if(o.shadow!==false)m.layers.enable(1);sc.add(m);return m;};
const inst=(b,n,sc,o={})=>{const g=b.geo?b.geo():b;const m=new THREE.InstancedMesh(g,o.mat||objMat,n);const d=new Float32Array(n*4),r=Mo.rng(n);for(let i=0;i<n;i++){d[i*4]=r();d[i*4+2]=o.dyn?0:r();}g.setAttribute('iData',new THREE.InstancedBufferAttribute(d,4));m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(o.shadow!==false)m.layers.enable(1);m.count=o.dyn?0:n;sc.add(m);return m;};

// ---------- build ----------
const say=['چیا دهێنە چێکرن','ئاڤ چیای دکۆلیت','دار و وێستگەه دهێنە دانان','تێکسچەر دهێنە چێکرن'];
const tick=async(s,p)=>{if(CAP)window.stage=[s,p,performance.now()|0];state='load';$('lt').textContent=say[s];$('lb').style.width=((s+p)*25)+'%';await new Promise(r=>CAP?setTimeout(r,0):requestAnimationFrame(()=>setTimeout(r,0)));};
let Land,COL=[],trees=[],sunAz=-46,sunEl=15;
const terrMats=[],terr=[];
function setSun(az,el){sunAz=az;sunEl=el;const a=az*Math.PI/180,e=el*Math.PI/180,s=[Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)];U.uSun.value.set(...s);
 const o=sunHeights(Land,s),hf=new Uint16Array(o.length);for(let i=0;i<o.length;i++)hf[i]=THREE.DataUtils.toHalfFloat(o[i]);const t=new THREE.DataTexture(hf,512,512,THREE.RedFormat,HF);t.minFilter=t.magFilter=LF;t.needsUpdate=true;U.uSunH.value?.dispose();U.uSunH.value=t;pass(skyLut,skyRT);}
const skyRT=RT(512,256,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,wrapS:THREE.RepeatWrapping}),skyLut=fsMat(S.SKYLUT_FRAG,{uSun:U.uSun},true);U.uSky.value=skyRT.texture;
// tracks in the snow
const stMat=mat(S.STAMP_VERT,S.STAMP_FRAG,{depthTest:false,depthWrite:false,transparent:true,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor},{},true);
const stScene=new THREE.Scene(),stG=new THREE.PlaneGeometry(1,1),ST=2600;stG.setAttribute('iT',new THREE.InstancedBufferAttribute(new Float32Array(ST),1));const stM=new THREE.InstancedMesh(stG,stMat,ST);stM.frustumCulled=false;stM.count=0;stScene.add(stM);
const mapCam=new THREE.Camera();mapCam.projectionMatrix.set(1/32,0,0,0, 0,0,1/64,56/64, 0,-1/30,0,0, 0,0,0,1);mapCam.projectionMatrixInverse.copy(mapCam.projectionMatrix).invert();
const stQ=[],mt=new M4(),mt2=new M4(),qt=new THREE.Quaternion(),eu=new THREE.Euler(0,0,0,'YXZ'),v1=new V3(),v2=new V3(),v3=new V3(),ONE=new V3(1,1,1);
const stamp=(x,z,yaw,w,l,t=0)=>stQ.push([x,z,yaw,w,l,t]);
function flushStamps(){if(!stQ.length)return;let n=0;while(stQ.length&&n<ST){const[x,z,y,w,l,t]=stQ.shift(),c=Math.cos(y),s=Math.sin(y);mt.set(c*w,-s*l,0,x, 0,0,0,0, -s*w,-c*l,0,z, 0,0,0,1);stM.setMatrixAt(n,mt);stG.attributes.iT.array[n++]=t;}stM.count=n;stM.instanceMatrix.needsUpdate=true;stG.attributes.iT.needsUpdate=true;renderer.setRenderTarget(trackRT);renderer.render(stScene,mapCam);}

const MAXR=10,ROWS=MAXR*2+16,men=[],arms=[],boneD=new Float32Array((ROWS+1)*JOINTS*3*4),joints=()=>({M:Array.from({length:JOINTS},()=>new M4()),G:new M4(),mz:new V3()});
let nearT=[],cards,bills,toyT,impRT,partM,snowM,gun,casM,bulM;const NT=touch?700:1500;

let MP=MAPS[0],mapIx=-1,mapM=[],SP=[];
const own=m=>{mapM.push(m);return m;},drop=()=>{for(const m of mapM){m.removeFromParent();m.geometry.dispose();if(m.isInstancedMesh)m.dispose();if(m.userData.own)m.material.dispose();for(const l of[realG,toyG]){const i=l.indexOf(m);if(i>=0)l.splice(i,1);}}mapM=[];COL=[];trees=[];};
// where people and robots appear: the same places for both sides
const spots=()=>{const a=[];if(!MP.arena){for(const z of[2,-14,-30,-46,-62,-78,-94,-110])for(const q of[-4.5,4.5])a.push([pathX(z)+q,z]);}else for(const[x,z]of[[-24,24.5],MP.id==='village'?[-6.5,20.5]:[0,22.6],[24.5,24.5],[-25,9.5],[8,12.6],[-6,1.6]])for(const s of[1,-1])a.push([x*s,CZ+z*s]);
 return a.map(([x,z])=>{const o={x,z};for(let i=0;i<6;i++)resolve(o,.6,Land.at(o.x,o.z)+.05);return[o.x,o.z,MP.arena?Math.atan2(o.x,o.z-CZ):o.z<-54?Math.PI:0];});};
async function buildMap(ix){if(ix===mapIx)return;state=document.body.dataset.s='load';$('lb').style.width=0;drop();mapIx=ix;MP=setMap(ix);U.uSnow.value=MP.snow;U.uGC.value.set(...MP.gc);U.uRC.value.set(...MP.rc);finM.uniforms.uExp.value=MP.exp;
 Land=await buildLand(tick);
 {const rg=new Float32Array(N*N*2),nm=new Uint8Array(N*N*4),c=MAP/N;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=j*N+i;rg[k*2]=Land.h[k];rg[k*2+1]=Land.lo[k];const l=Land.h[j*N+Math.max(0,i-1)],r=Land.h[j*N+Math.min(N-1,i+1)],d=Land.h[Math.max(0,j-1)*N+i],e=Land.h[Math.min(N-1,j+1)*N+i];let x=l-r,y=2*c,z=d-e,q=1/Math.hypot(x,y,z);nm[k*4]=x*q*127.5+127.5;nm[k*4+1]=y*q*127.5+127.5;nm[k*4+2]=z*q*127.5+127.5;nm[k*4+3]=255;}
  const t=new THREE.DataTexture(rg,N,N,THREE.RGFormat,THREE.FloatType);t.minFilter=t.magFilter=NF;t.needsUpdate=true;U.uHeight.value=t;const n=new THREE.DataTexture(nm,N,N);n.magFilter=LF;n.minFilter=THREE.LinearMipmapLinearFilter;n.generateMipmaps=true;n.anisotropy=4;n.needsUpdate=true;U.uHeight.old?.dispose();U.uNorm.value?.dispose();U.uHeight.old=t;U.uNorm.value=n;}
 {const p=[],ix=[],A=320,K=30;for(let k=0;k<=K;k++){const r=330*Math.pow(3300/330,(k/K));for(let a=0;a<=A;a++){const t=a/A*6.28318,x=Math.cos(t)*r,z=Math.sin(t)*r;p.push(x,base(x,z,5)[0]-(k<3?1.5:0),z);if(k<K&&a<A){const i=k*(A+1)+a;ix.push(i,i+1,i+A+1,i+1,i+A+2,i+A+1);}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const far=new THREE.Mesh(g,mat(S.TERR_VERT,S.TERR_FRAG,{defines:{FAR:1},side:THREE.DoubleSide},{uC:u(new THREE.Vector2()),uS:u(1),uHC:u(new THREE.Vector2()),uHS:u(0)}));far.frustumCulled=false;far.renderOrder=20;far.userData.own=1;own(far);scene.add(far);}
 await tick(2,0);
 setSun(MP.az,MP.el);
 const pr=Mo.props((x,z)=>Land.at(x,z),pathX,pathY,MP);COL=pr.C;const pm=own(mesh(pr.real,scene));realG.push(pm);toyG.push(own(mesh(pr.toy,scene)));
 // what lies under a roof stays free of snow
 {const only=new THREE.Scene(),m=new THREE.Mesh(pm.geometry,depMat);m.frustumCulled=false;only.add(m);renderer.setRenderTarget(topRT);renderer.clear();renderer.render(only,mapCam);}
 await tick(2,.3);
 const r=Mo.rng(41);const free=(x,z,q)=>COL.every(c=>Math.hypot(x-c.x,z-c.z)>q+(c.r||Math.hypot(c.hw,c.hd)));
 let tries=0;while(trees.length<NT*MP.trees&&tries++<90000){const a=r()*6.283,R=12+Math.sqrt(r())*345,x=Math.cos(a)*R,z=-50+Math.sin(a)*R,d=x-pathX(clamp(z,-150,40));if(Math.abs(x)>370||Math.abs(z)>370)continue;if(MP.arena&&Math.hypot(Math.max(0,Math.abs(x)-HALF),Math.max(0,Math.abs(z-CZ)-HALF))<3)continue;const inC=!MP.arena&&z>-122&&z<12;if(inC&&d>-24&&d<11.5)continue;if(inC&&Math.abs(d)<22&&(r()>.45||!free(x,z,2.4)))continue;if(Land.ny(x,z)<.70||Math.hypot(x-13.5,z+38)<4)continue;const y=Land.at(x,z);if(y>85)continue;if(trees.some(t=>Math.abs(t.x-x)<2.2&&Math.abs(t.z-z)<2.2))continue;const s=.65+r()*.75;trees.push({x,z,y,s,a:r()*6.28,k:r()*3|0});if(inC&&Math.abs(d)<24)COL.push({x,z,r:.24*s,y0:y-1,y1:y+7*s});}
 if(!nearT.length){const kinds=[1,2,3].map(s=>Mo.spruce(s,9));nearT=kinds.map(k=>inst(k,160,scene,{mat:treeMat,dyn:true}));for(const m of nearT){const d=m.geometry.attributes.iData;for(let i=0;i<d.count;i++)d.array[i*4+2]=(i*.618)%1;}realG.push(...nearT);}
 const TN=Math.max(1,trees.length);toyT=own(inst(Mo.toyTree(),TN,scene,{shadow:false}));toyT.count=trees.length;trees.forEach((t,i)=>{mt.compose(v1.set(t.x,t.y,t.z),qt.setFromEuler(eu.set(0,t.a,0)),v2.setScalar(t.s*1.05));toyT.setMatrixAt(i,mt);});toyG.push(toyT);
 if(!impRT){impRT=RT(384,768,{type:THREE.UnsignedByteType,depthBuffer:true,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});{const s=new THREE.Scene();s.add(new THREE.Mesh(nearT[0].geometry,mat(S.OBJ_VERT,S.IMP_FRAG,{side:THREE.DoubleSide})));const c=new THREE.OrthographicCamera(-2.6,2.6,9.4,-.1,.1,20);c.position.z=10;renderer.setClearColor(0,0);renderer.setRenderTarget(impRT);renderer.clear();U.uL.value=2;renderer.render(s,c);}}
 const cv=(o)=>mat(S.CARD_VERT,S.CARD_FRAG,{side:THREE.DoubleSide},{uImp:u(impRT.texture),uSz:u(new THREE.Vector2(2.6,9.5)),uMode:u(o)});
 const cg=(cross)=>{const p=[],ix=[];(cross?[0,1]:[0]).forEach((k,i)=>{p.push(-1,0,k,1,0,k,1,1,k,-1,1,k);ix.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);return g;};
 cards=new THREE.InstancedMesh(cg(true),cv(0),TN);bills=new THREE.InstancedMesh(cg(false),cv(1),TN);for(const m of[cards,bills]){m.frustumCulled=false;m.renderOrder=30;m.userData.own=1;own(m);scene.add(m);realG.push(m);}
 // rocks and dry stalks
 const rk=[11,12,13].map(s=>own(inst(Mo.rock(s,2),70,scene))),gs=[1,2,3].map(s=>own(inst(Mo.stalks(s),touch?90:220,scene,{shadow:false})));
 for(const m of rk)for(let i=0;i<m.count;i++){let x,z,d,s;if(MP.arena){let k=0;do{const a=r()*6.283,q=r()<.35?r()*HALF:HALF+1+r()*26;x=Math.cos(a)*q;z=CZ+Math.sin(a)*q;s=q>HALF?.6+r()*2.4:.10+r()*.22;d=99;}while(k++<40&&!free(x,z,s));}else do{z=8-r()*128;d=(r()<.5?-1:1)*(6+r()*24);x=pathX(z)+d;s=(Math.abs(d)>16?.7+r()*2.6:.12+r()*r()*.95);}while(!free(x,z,s*.8)||Land.ny(x,z)<.8);const y=Land.at(x,z);mt.compose(v1.set(x,y+s*.12,z),qt.setFromEuler(eu.set(r()*.5,r()*6.28,r()*.5)),v2.setScalar(s));m.setMatrixAt(i,mt);if(s>.42&&Math.abs(d)<24)COL.push({x,z,r:s*.82,y0:y-1,y1:y+s*.78});}
 for(const m of gs)for(let i=0;i<m.count;i++){let x,z,d;if(MP.arena)do{x=(r()-.5)*64;z=CZ+(r()-.5)*64;}while(!free(x,z,.3));else do{z=9-r()*132;d=(r()<.5?-1:1)*(3.6+r()*19);x=pathX(z)+d;}while(!free(x,z,.3));mt.compose(v1.set(x,Land.at(x,z)-.03,z),qt.setFromEuler(eu.set(0,r()*6.28,0)),v2.setScalar(.6+r()*.8));m.setMatrixAt(i,mt);}
 realG.push(...rk,...gs);
 // old tyre tracks and footprints
 renderer.setClearColor(0,1);renderer.setRenderTarget(trackRT);renderer.clear();if(MP.id!=='village')
 for(const o of[-.85,.85])for(let z=8;z>-120;z-=.2){const x=pathX(z)+o+Math.sin(z*.11)*.5;stamp(x,z,-Math.atan2(pathX(z-.5)-pathX(z),.5),.27,.10,1);}flushStamps();
 if(!MP.arena)for(let k=0;k<6;k++){let x=pathX(4)+(r()-.5)*8,z=6,a=0;for(let i=0;i<230&&z>-119;i++){a=clamp(a+(r()-.5)*.35,-.6,.6);x+=Math.sin(a)*.56;z-=Math.cos(a)*.56;if(Math.abs(x-pathX(z))>13)a-=Math.sign(x-pathX(z))*.35;const s=i%2?.11:-.11;stamp(x+Math.cos(a)*s,z+Math.sin(a)*s,-a,.13,.32);}}flushStamps();
 SP=spots();lastBin=[1e9,0];parts.length=0;}
async function build(){const r=Mo.rng(43);
 for(const r of[shRT,shWRT,topRT]){renderer.setRenderTarget(r);renderer.clear();}
 // ground: nested rings, 12.5 cm cells at your feet, each ring twice as coarse
 const grid=hole=>{const p=[],ix=[],n=32,id=(x,z)=>(z+n)*(2*n+1)+x+n;for(let z=-n;z<=n;z++)for(let x=-n;x<=n;x++)p.push(x,0,z);for(let z=-n;z<n;z++)for(let x=-n;x<n;x++){if(hole&&x>=-15&&x<14&&z>=-15&&z<14)continue;ix.push(id(x,z),id(x,z+1),id(x+1,z),id(x+1,z),id(x,z+1),id(x+1,z+1));}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);return g;};const g0=grid(false),g1=grid(true);
 for(let i=0;i<8;i++){const m=mat(S.TERR_VERT,S.TERR_FRAG,{},{uC:u(new THREE.Vector2()),uS:u(.125*2**i),uHC:u(new THREE.Vector2()),uHS:u(i?32*.125*2**(i-1):0)});terrMats.push(m);const q=new THREE.Mesh(i?g1:g0,m);q.frustumCulled=false;q.renderOrder=10+i;scene.add(q);}
 await buildMap(CAP?.map||0);
 // people: four soldiers, near and far, bent on the graphics card
 {const t=new THREE.DataTexture(boneD,JOINTS*3,ROWS+1,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;U.uBones.value=t;const[c,n]=await skins(touch&&quality<1);U.uPeoC.value=c;U.uPeoN.value=n;await tick(2,.9);
  for(const lods of bodies())men.push(lods.map(g=>{const m=inst(g,ROWS,scene,{dyn:true});for(let i=0;i<ROWS;i++)m.setMatrixAt(i,mt.identity());return m;}));}
 {const b=new Mo.B();b.mt(9,.62,.38,.14).at().lathe([[0,-.0225],[.0048,-.0225],[.0048,-.021],[.0040,-.020],[.0048,-.0185],[.0048,.012],[.0032,.016],[.0032,.0225],[.0026,.0225],[.0026,-.01],[0,-.01]],16);casM=inst(b,40,scene,{dyn:true,shadow:false});
  const c=new Mo.B();c.mt(9,.62,.25,.12).at(0,0,0,-Math.PI/2).lathe([[0,-.10],[.030,-.10],[.036,-.09],[.040,-.06],[.040,-.03],[.0375,-.027],[.0375,-.02],[.040,-.017],[.040,.03],[.036,.07],[.027,.11],[.014,.14],[.004,.153],[0,.155]],36);bulM=inst(c,40,scene,{dyn:true,shadow:false});}
 // the rifle has its own small scene and camera
 const RF=Mo.rifle();gun={g:new THREE.Group(),real:new THREE.Group(),toy:new THREE.Group()};wscene.add(gun.g);gun.g.add(gun.real,gun.toy);const wm=(b,p)=>{const m=new THREE.Mesh(b.geo(),objMat);m.frustumCulled=false;p.add(m);return m;};gun.body=wm(RF.body,gun.real);gun.mag=wm(RF.mag,gun.real);gun.lh=wm(RF.lh,gun.real);gun.rh=wm(RF.rh,gun.real);gun.lh.visible=gun.rh.visible=false;gun.arms=inst(ownArms(),1,wscene,{dyn:true});gun.arms.setMatrixAt(0,new M4());gun.arms.geometry.attributes.iData.array.set([1,ROWS,0,1]);gun.arms.count=1;gun.J=joints().M;gun.L=new V3();wm(RF.toy,gun.toy);gun.glass=new THREE.Mesh(RF.glass.geo(),glassMat);gun.glass.frustumCulled=false;gun.glass.renderOrder=5;gun.real.add(gun.glass);gun.tris=RF.body.tris+RF.mag.tris;for(const w of WPN){let g;if(GUNS[w.id])g=gunGeo(GUNS[w.id]);else{g=new THREE.BufferGeometry();const A=RF.body.geo(),C=RF.mag.geo();C.translate(0,0,.115);for(const k in A.attributes){const x=A.attributes[k],y=C.attributes[k],f=new Float32Array(x.array.length+y.array.length);f.set(x.array);f.set(y.array,x.array.length);g.setAttribute(k,new THREE.BufferAttribute(f,x.itemSize));}}g.translate(0,w.gy||0,w.gz||0);arms.push(inst(g,ROWS,scene,{dyn:true}));}
 gun.base=[gun.body,gun.mag,gun.glass];gun.alt=WPN.map(w=>{if(!GUNS[w.id])return null;const m=new THREE.Mesh(gunGeo(GUNS[w.id]),objMat);m.frustumCulled=false;m.visible=false;m.position.set(0,w.gy||0,w.gz||0);gun.g.add(m);return m;});
 // particles and falling snow
 {const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);for(const[n,k]of[['iP',4],['iV',4],['iC',4],['iK',2]]){const a=new THREE.InstancedBufferAttribute(new Float32Array(PMAX*k),k);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,a);}
  partM=new THREE.Mesh(g,mat(FR+S.PART_VERT,FR+S.PART_FRAG,{transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor}));partM.frustumCulled=false;partM.renderOrder=3;fx.add(partM);
  const s=new THREE.InstancedBufferGeometry();s.setAttribute('position',g.attributes.position);s.setIndex(g.index);const o=new Float32Array(1500*3);for(let i=0;i<o.length;i++)o[i]=r();s.setAttribute('iO',new THREE.InstancedBufferAttribute(o,3));s.instanceCount=Q.snow;snowM=new THREE.Mesh(s,mat(S.SNOW_VERT,S.SNOW_FRAG,{transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor}));snowM.frustumCulled=false;snowM.renderOrder=2;fx.add(snowM);
  const q=new THREE.Mesh(fsGeo,compMat);q.frustumCulled=false;q.renderOrder=1;fx.add(q);}
 // twelve surfaces
 const mk=()=>{const t=new THREE.WebGLArrayRenderTarget(Q.tex,Q.tex,12,{depthBuffer:false}),x=t.texture;x.minFilter=THREE.LinearMipmapLinearFilter;x.magFilter=LF;x.wrapS=x.wrapT=THREE.RepeatWrapping;x.generateMipmaps=false;x.anisotropy=16;return t;};
 const A=mk(),Bt=mk(),m1=fsMat(S.TEX_FRAG,{uLay:u(0)},true),m2=fsMat(S.TEX_FRAG2,{uLay:u(0),uPx:u(1/Q.tex),uTA:U.uTA},true);
 for(let i=0;i<12;i++){m1.uniforms.uLay.value=i;A.texture.generateMipmaps=i===11;pass(m1,A,i);if(i===11){renderer.setRenderTarget(null);}await tick(3,i/24);}U.uTA.value=A.texture;
 for(let i=0;i<12;i++){m2.uniforms.uLay.value=i;Bt.texture.generateMipmaps=i===11;pass(m2,Bt,i);await tick(3,.5+i/24);}renderer.setRenderTarget(null);U.uTB.value=Bt.texture;
}

// the guns that came from the internet: unpack, sort wood from metal, wear along the edges
function gunGeo(G){const un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,P=new Int16Array(un(G.p)),Nn=new Int8Array(un(G.n)),K=new Uint8Array(un(G.m)),p=[],n=[],c=[],m=[],uv=[];
 for(let t=0;t<K.length;t+=3){const q=[0,1,2].map(i=>{const k=t+i;return[[P[k*3]/1e4,P[k*3+1]/1e4,P[k*3+2]/1e4],[Nn[k*3]/127,Nn[k*3+1]/127,Nn[k*3+2]/127],K[k]&16?.62:0];}),av=j=>[0,1,2].map(i=>(q[0][j][i]+q[1][j][i]+q[2][j][i])/3),mid=[av(0),av(1),0],[r,g,b]=G.pal[K[t]&15],wood=r>b*1.6&&r>.07;
  for(let i=0;i<3;i++)for(const v of[q[i],q[(i+1)%3],mid]){p.push(...v[0]);n.push(...v[1]);c.push(...(wood?[r*1.25,g*.80,b*.50]:[r*1.1+.012,g*1.1+.012,b*1.1+.013]));m.push(wood?18:2,v[2]);uv.push(0,0);}}
 const g=new THREE.BufferGeometry(),f=(k,a,z)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,z));f('position',p,3);f('normal',n,3);f('uv',uv,2);f('aCol',c,3);f('aM',m,2);return g;}

// ---------- particles ----------
const PMAX=700,parts=[];
const rnd=Mo.rng(1234),rr=(a,b)=>a+(b-a)*rnd();
const puff=o=>{if(parts.length<PMAX-60)parts.push({k:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,s:.1,g:0,l:1,m:1,dr:1,gr:0,r:1,G:1,b:1,a:1,ro:rr(0,6.28),st:0,...o,m:o.l||1});};
function sparks(x,y,z,n,sp,c=[14,6,1.6]){for(let i=0;i<n;i++){const a=rr(0,6.28),e=rr(-.4,1),q=sp*rr(.3,1);puff({k:1,x,y,z,vx:Math.cos(a)*q,vy:e*q+1,vz:Math.sin(a)*q,s:rr(.004,.010),l:rr(.25,.9),gr:-9.8,dr:.96,r:c[0],G:c[1],b:c[2],st:.022});}}
let shake=0;const lights=[0,1,2,3].map(()=>({t:0,m:1})),push={8:{t:0},9:{t:0}};
const light=(i,x,y,z,c,m)=>{lights[i]={x,y,z,c,t:m,m};};

// ---------- game state ----------
const pl={x:0,y:0,z:0,vx:0,vz:0,vy:0,yaw:0,pitch:0,hp:100,hurtT:9,ground:true,bob:0,px:0,py:0,pz:0,stepD:0,land:0};
// b/h/l: damage to body, head, legs of a robot; pv: how much of it a player takes; sp/sa: spread from the hip and through the sight; mz: muzzle
const WPN=[
 {id:'rifle',nm:'تفەنگ',b:36,h:100,l:22,pv:.6,cd:.095,mag:30,res:150,sp:.008,sa:.0012,rc:.0075,rel:1.9,auto:1,n:1,fov:48,mz:[.026,-.43],ay:-.1172,az:-.27,snd:[1,1,1]},
 {id:'ak',nm:'کلاشینکۆف',b:44,h:120,l:27,pv:.62,cd:.112,mag:30,res:120,sp:.012,sa:.0022,rc:.0115,rel:2.1,auto:1,n:1,fov:50,mz:[.050,-.66],gz:-.035,gy:.0,ay:-.1345,az:-.24,lh:[.012,-.30],snd:[.82,1.1,1.25]},
 {id:'smg',nm:'ڕەشاشا بچووک',b:25,h:62,l:16,pv:.6,cd:.064,mag:34,res:170,sp:.014,sa:.0045,rc:.0050,rel:1.6,auto:1,n:1,fov:54,mz:[.054,-.45],gz:-.035,gy:.0,ay:-.1265,az:-.26,lh:[.005,-.21],snd:[1.35,.75,.7]},
 {id:'shotgun',nm:'پۆمپا',b:17,h:24,l:11,pv:.72,cd:.78,mag:7,res:35,sp:.040,sa:.030,rc:.034,rel:2.5,auto:0,n:9,fov:56,mz:[.052,-.65],gz:-.035,gy:.02,ay:-.0905,az:-.24,lh:[.018,-.33],snd:[.6,1.5,1.9]},
 {id:'sniper',nm:'سنایپەر',b:125,h:320,l:80,pv:.82,cd:1.2,mag:5,res:25,sp:.045,sa:.0002,rc:.030,rel:2.7,auto:0,n:1,fov:13,scope:1,mz:[.066,-.90],gz:-.035,gy:.01,ay:-.115,az:-.20,lh:[.005,-.28],snd:[.68,1.6,2.4]},
 {id:'pistol',nm:'دەمانچە',b:34,h:90,l:20,pv:.8,cd:.15,mag:12,res:72,sp:.008,sa:.0025,rc:.0130,rel:1.3,auto:0,n:1,fov:58,mz:[.088,-.24],gz:-.035,gy:.0,ay:-.111,az:-.34,lh:[-.035,-.055],snd:[1.2,.8,.8]}];
let W_=WPN[0],ammo=[];const fillAmmo=()=>{ammo=WPN.map(w=>({mag:w.mag,res:w.res}));};
const giveAmmo=k=>{ammo[W_.i].mag=wp.mag;ammo[W_.i].res=wp.res;WPN.forEach((w,i)=>{ammo[i].res=Math.min(w.res*1.6|0,ammo[i].res+Math.ceil(w.mag*k));});wp.res=ammo[W_.i].res;};
WPN.forEach((w,i)=>w.i=i);
function pick(i,quiet){i=(i+WPN.length)%WPN.length;if(!quiet&&(i===W_.i||state!=='play'||down>0))return;if(!quiet){ammo[W_.i].mag=wp.mag;ammo[W_.i].res=wp.res;}W_=WPN[i];wp.mag=ammo[i].mag;wp.res=ammo[i].res;wp.rel=0;wp.draw=quiet?0:.38;wp.cd=quiet?0:.38;wp.held=1;
 if(gun){const b=i===0;for(const m of gun.base)m.visible=b;gun.alt.forEach((m,k)=>{if(m)m.visible=k===i;});}if(!quiet)play('bolt');hud();}
const wp={mag:30,res:150,cd:0,rel:0,kick:0,ads:0,rx:0,ry:0,sw:0,spr:0,heat:0};
let robots=[],bullets=[],shells=[],state='load',wave=0,left=0,spawnT=0,kills=0,score=0,waveT=0,fogA_=0,front=200,ts=1,slow=0,slowCd=8,simT=0,hitM=0,endless=false,simN=0;
let shotAt=-1e9,down=0,safe=0,mode='solo',team=0,deaths=0,shots=0;
let ft=16,calm=0;const input={f:0,b:0,l:0,r:0,run:0,fire:0,ads:0,jump:0,mx:0,my:0};
const WAVES=[3,4,6,7,9];
function putMe(s){Object.assign(pl,{x:s[0],z:s[1],vx:0,vz:0,vy:0,yaw:s[2],pitch:-.03,hp:100,hurtT:9,bob:0,stepD:0,ground:true});pl.y=floorAt(pl.x,pl.z,Land.at(pl.x,pl.z)+.3);pl.px=pl.x;pl.py=pl.y;pl.pz=pl.z;const i=W_.i;fillAmmo();pick(i,1);Object.assign(wp,{cd:.3,rel:0,kick:0,ads:0});down=0;safe=mode==='solo'?0:1.6;document.body.classList.remove('down');}
function reset(){robots=[];bullets=[];shells=[];parts.length=0;deaths=0;wp.clear=0;putMe(MP.arena?SP[0]:[pathX(2)-1.2,2,0]);wave=0;kills=0;score=0;waveT=0;left=0;fogA_=0;front=200;ts=1;slow=0;slowCd=8;endless=false;if(versus()){left=0;hud();}else nextWave();}
const versus=()=>mode==='ffa'||mode==='team';
function nextWave(){wave++;left=WAVES[wave-1]||8+wave;spawnT=2.2;waveT=0;front=175;hud();}
function addRobot(x,z,o={}){robots.push({id:++rid,x,z,y:Land.at(x,z),yaw:Math.atan2(pl.x-x,pl.z-z)+Math.PI,hp:85+wave*15,ph:rr(0,6),sp:rr(1.7,2.3)+wave*.1,sd:rnd(),cd:rr(1.6,3.2),aim:0,burst:0,st:rr(-1,1),stT:rr(1,3),hit:0,hx:0,dead:0,mv:0,foot:0,rng:rr(10,17),...joints(),w:rnd()<.65?1:2,heat:0,...o});}
let rid=0;const people=()=>{const a=down>0||state==='dead'?[]:[pl];for(const m of mates.values())if(m.ok&&!m.dead)a.push(m);return a.length?a:[pl];};
const nearest=(x,z)=>{let b=null,d=1e9;for(const p of people()){const q=Math.hypot(p.x-x,p.z-z);if(q<d){d=q;b=p;}}return b;};
function spawn(){if(MP.arena){const P=people(),s=SP.map(q=>[q,Math.min(...P.map(p=>Math.hypot(p.x-q[0],p.z-q[1])))]).sort((a,b)=>b[1]-a[1])[rnd()*5|0][0];addRobot(s[0]+rr(-1,1),s[1]+rr(-1,1));return;}const far=pl.z<-62?6:Math.max(-116,pl.z-rr(38,52));const z=pl.z<-62?rr(0,7):far,x=pathX(z)+rr(-7,7);addRobot(x,z);}

// ---------- collision ----------
const loc=(c,x,z)=>{const dx=x-c.x,dz=z-c.z;return[c.c*dx-c.s*dz,c.s*dx+c.c*dz];};
function resolve(o,rad,y){for(const c of COL){if(y+.35>c.y1||y+1.8<c.y0)continue;if(c.r){const dx=o.x-c.x,dz=o.z-c.z,d=Math.hypot(dx,dz),m=c.r+rad;if(d<m&&d>1e-4){o.x=c.x+dx/d*m;o.z=c.z+dz/d*m;}}else{if(Math.abs(o.x-c.x)>6||Math.abs(o.z-c.z)>6)continue;const[a,b]=loc(c,o.x,o.z),qx=clamp(a,-c.hw,c.hw),qz=clamp(b,-c.hd,c.hd);let ex=a-qx,ez=b-qz,d=Math.hypot(ex,ez);if(d>=rad)continue;if(d<1e-5){const px=c.hw-Math.abs(a),pz=c.hd-Math.abs(b);if(px<pz){ex=Math.sign(a)||1;ez=0;d=-px;}else{ex=0;ez=Math.sign(b)||1;d=-pz;}const k=rad-d;o.x+=(c.c*ex+c.s*ez)*k;o.z+=(-c.s*ex+c.c*ez)*k;}else{const k=(rad-d)/d;o.x+=(c.c*ex+c.s*ez)*k;o.z+=(-c.s*ex+c.c*ez)*k;}}}
 if(MP.arena){o.x=clamp(o.x,-HALF-.6,HALF+.6);o.z=clamp(o.z,CZ-HALF-.6,CZ+HALF+.6);return;}const cx=pathX(clamp(o.z,-118,7));o.z=clamp(o.z,-118,7);o.x=clamp(o.x,cx-18.6,cx+18.6);}
function floorAt(x,z,y){let h=Land.at(x,z);for(const c of COL)if(y+.36>=c.y1&&c.y1>h){if(c.r){if(Math.hypot(x-c.x,z-c.z)<c.r)h=c.y1;}else{const[a,b]=loc(c,x,z);if(Math.abs(a)<c.hw&&Math.abs(b)<c.hd)h=c.y1;}}return h;}
function ray(o,d,max){let t=max,n=null;for(const c of COL){const ex=c.x-o.x,ez=c.z-o.z,q=ex*d.x+ez*d.z;if(q<-6||q>t+6)continue;if(c.r){const A=d.x*d.x+d.z*d.z,B=-(ex*d.x+ez*d.z),C=ex*ex+ez*ez-c.r*c.r,D=B*B-A*C;if(D<0||A<1e-6)continue;const s=(-B-Math.sqrt(D))/A,y=o.y+d.y*s;if(s>0&&s<t&&y>c.y0&&y<c.y1){t=s;n=c;}}else{const[a,b]=loc(c,o.x,o.z),dx=c.c*d.x-c.s*d.z,dz=c.s*d.x+c.c*d.z;let t0=0,t1=t;for(const[p,v,l,h]of[[a,dx,-c.hw,c.hw],[b,dz,-c.hd,c.hd],[o.y,d.y,c.y0,c.y1]]){if(Math.abs(v)<1e-7){if(p<l||p>h)t1=-1;continue;}let i=(l-p)/v,j=(h-p)/v;if(i>j)[i,j]=[j,i];t0=Math.max(t0,i);t1=Math.min(t1,j);}if(t0<t1&&t0>0&&t0<t){t=t0;n=c;}}}
 for(let s=.5,p=0;s<t;p=s,s+=.5+s*.02){if(o.y+d.y*s<Land.at(o.x+d.x*s,o.z+d.z*s)){let a=p,b=s;for(let i=0;i<6;i++){const m=(a+b)/2;o.y+d.y*m<Land.at(o.x+d.x*m,o.z+d.z*m)?b=m:a=m;}t=b;n='g';break;}}
 return[t,n];}

// ---------- people ----------
// how a gun sits in the hands: b butt, g grip, f front hand
// where the left hand takes the magazine: y, z
const MAGP=[[-.11,.12],[-.11,-.22],[-.10,-.16],[-.04,-.12],[-.05,-.12],[-.12,-.01]];
const HOLD=[[-.02,.20,-.075,.03,-.02,-.22],[.04,.22,0,-.04,.07,-.38],[.04,.18,0,-.03,.04,-.29],[-.02,.19,-.022,-.030,0,-.38],[.02,.27,-.01,-.02,.02,-.33],[.06,.44,0,-.02,-.02,-.02]].map((h,i)=>({by:h[0],bz:h[1],gy:h[2],gz:h[3],fy:h[4],fz:h[5],small:i===5,mz:WPN[i].mz}));
const face4=b=>b.who??=b.av?[...b.pid].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)>>>0&3:b.sd*4|0;
function pose(b){const g=b.tg||pl;bend(b,SK[face4(b)],HOLD[b.w]||HOLD[1],b.el??clamp(Math.atan2(g.y+1.35-(b.y+1.5),Math.hypot(g.x-b.x,g.z-b.z)),-.9,.9)*b.aim,simT);}
const HITS=[[2,0,.115,-.01,.135,3],[1,0,.24,0,.20,1],[1,0,.05,0,.18,1],[0,0,0,0,.17,1],[7,0,-.2,0,.10,.6],[8,0,-.2,0,.08,.6],[10,0,-.2,0,.10,.6],[11,0,-.2,0,.08,.6],[3,0,-.14,0,.07,.5],[4,0,-.14,0,.06,.5],[5,0,-.14,0,.07,.5],[6,0,-.14,0,.06,.5]];
const foes=()=>versus()?[...mates.values()].filter(m=>m.ok&&foe(m)):robots;
function hitRobot(o,d,max){let best=null,t=max;for(const b of foes()){if(b.dead)continue;v3.set(b.x-o.x,b.y+1-o.y,b.z-o.z);const q=v3.dot(d);if(q<0||v3.lengthSq()-q*q>2.4)continue;for(const[i,x,y,z,r,k]of HITS){v3.set(x,y,z).applyMatrix4(b.M[i]);const ex=v3.x-o.x,ey=v3.y-o.y,ez=v3.z-o.z,p=ex*d.x+ey*d.y+ez*d.z,dd=ex*ex+ey*ey+ez*ez-p*p;if(p>0&&dd<r*r){const s=p-Math.sqrt(r*r-dd);if(s<t){t=s;best=[b,k];}}}}return best?[t,...best]:null;}
const credit=head=>{kills++;score+=head?150:100;giveAmmo(.5);play('kill');hud();};
function kill(b,d,head,mine=true){if(b.dead)return;b.dead=.0001;if(mine)credit(head);const fx=-Math.sin(b.yaw),fz=-Math.cos(b.yaw);let dir=d.x*fx+d.z*fz>.15?-1:1;
 // no falling through a wall: the free side wins
 const room=k=>ray(v1.set(b.x,b.y+.9,b.z),v2.set(-fx*k,0,-fz*k),1.9)[0];if(room(dir)<1.8&&room(-dir)>room(dir))dir=-dir;const hx=b.x-fx*dir*1.5,hz=b.z-fz*dir*1.5;fallStart(b,dir,clamp(Math.atan2(floorAt(hx,hz,b.y+.3)-b.y,1.5),-.5,.5));
 {const p=new V3(),q=new THREE.Quaternion();b.G.decompose(p,q,v1);b.deb={p,q,v:new V3(fx*.7+rr(-.2,.2),rr(-.1,.15),fz*.7+rr(-.2,.2)),w:new V3(fz*1.5,rr(-.6,.6),-fx*1.5).multiplyScalar(rr(.7,1.2)),r:0};}play('fall',panOf(b.x,b.z),Math.hypot(b.x-pl.x,b.z-pl.z));if(b.av)return;
 if(!net.on&&left<=0&&robots.every(q=>q.dead)){slow=ft<28?.6:0;slowCd=6;}hud();}
const panOf=(x,z)=>{const a=Math.atan2(x-pl.x,-(z-pl.z))+pl.yaw;return Math.sin(a)*.85;};

// ---------- one fixed step of 1/60 s ----------
const fw=new V3(),rt=new V3(),eye=new V3();
function step(dt){simT+=dt;simN++;const play_=state==='play'||net.on&&live&&state==='pause';if(net.on)netStep(dt);safe=Math.max(0,safe-dt);pl.px=pl.x;pl.py=pl.y;pl.pz=pl.z;
 if(play_&&!(down>0)){const sy=Math.sin(pl.yaw),cy=Math.cos(pl.yaw);let ix=input.r-input.l+input.mx,iz=input.b-input.f+input.my;const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il;}const run=input.run&&iz<-.3&&!input.ads&&!wp.rel;const sp=(run?6.6:4.0)*(input.ads?.6:1);const tx=(cy*ix+sy*iz)*sp,tz=(-sy*ix+cy*iz)*sp,k=1-Math.exp(-dt*(pl.ground?11:2.5));pl.vx+=(tx-pl.vx)*k;pl.vz+=(tz-pl.vz)*k;pl.x+=pl.vx*dt;pl.z+=pl.vz*dt;resolve(pl,.36,pl.y);
  if(input.jump&&pl.ground){pl.vy=4.7;pl.ground=false;}pl.vy-=12.5*dt;pl.y+=pl.vy*dt;const fl=floorAt(pl.x,pl.z,pl.py);if(pl.y<=fl||(pl.ground&&pl.y-fl<.3&&pl.vy<=0)){if(!pl.ground){pl.land=.10;play('land');}pl.y=fl;pl.vy=0;pl.ground=true;}else pl.ground=false;
  const v=Math.hypot(pl.vx,pl.vz);wp.sw+=((run?1:0)-wp.sw)*(1-Math.exp(-dt*9));if(pl.ground){pl.bob+=v*dt*1.75;pl.stepD+=v*dt;if(pl.stepD>(run?1.25:.78)){pl.stepD=0;pl.foot=!pl.foot;const s=pl.foot?.12:-.12;stamp(pl.x+cy*s,pl.z-sy*s,pl.yaw,.13,.32);play('step',s*2);if(run)puff({x:pl.x,y:pl.y+.08,z:pl.z,vy:.5,s:.10,g:.5,l:.5,r:.75,G:.77,b:.8,a:.25});}}
  pl.land*=Math.exp(-dt*9);pl.hurtT+=dt;if(pl.hurtT>4.5)pl.hp=Math.min(100,pl.hp+dt*14);
  shoot(dt,run);}
 if(play_&&!versus()&&(!net.on||net.host))waves(dt);
 // slow motion
 if(net.on){slow=0;ts=1;}else if(slow>0){slow-=dt/Math.max(ts,.05);ts+=(.35-ts)*.25;if(slow<=0)slow=0;}else ts+=(1-ts)*.10;slowCd-=dt;snd.slow=mix(.55,1,ts);
 for(const b of robots)brain(b,dt,play_);robots=robots.filter(b=>b.dead<14);for(const m of mates.values())if(m.ok)friend(m,dt);
 for(const b of bullets){const ox=b.x,oz=b.z,oy=b.y;b.x+=b.dx*b.v*dt;b.y+=b.dy*b.v*dt;b.z+=b.dz*b.v*dt;b.l-=dt;const ex=pl.x-ox,ey=pl.y+1.35-oy,ez=pl.z-oz,q=clamp(ex*b.dx+ey*b.dy+ez*b.dz,0,b.v*dt),cx=ox+b.dx*q-pl.x,cz=oz+b.dz*q-pl.z,cy=oy+b.dy*q-pl.y,h=Math.hypot(cx,cz);
  if(play_&&!(down>0)&&h<.36&&cy>0&&cy<1.85){b.l=0;hurt(7+wave);}
  else if(play_&&!(down>0)){const to=ex*b.dx+ez*b.dz;if(to<5&&to>0&&h<9&&!b.fly){const m=Math.hypot(ex-b.dx*to,ez-b.dz*to);if(m<1.3&&m>.36&&cy>-.5){b.fly=1;const near=slowCd<=0&&!net.on&&!input.fire&&ft<28;if(near){slow=.45;slowCd=25;ts=.4;}play('fly',panOf(pl.x-ex+b.dx*to,pl.z-ez+b.dz*to),0);}}}
  if(b.y<Land.at(b.x,b.z)){b.l=0;impact(b.x,b.y,b.z,'g');}else{v1.set(ox,oy,oz);v2.set(b.dx,b.dy,b.dz);if((b.n=(b.n|0)+1)%2){const[t,n]=ray(v1,v2,b.v*dt*2);if(n&&n!=='g'){b.l=0;impact(ox+b.dx*t,oy+b.dy*t,oz+b.dz*t,n);}}}}
 bullets=bullets.filter(b=>b.l>0);
 for(const s of shells){s.v.y-=9.8*dt;s.p.addScaledVector(s.v,dt);const g=Land.at(s.p.x,s.p.z)+.012;if(s.p.y<g){s.p.y=g;s.v.multiplyScalar(.2);s.v.y=0;s.w.multiplyScalar(.5);}eu.set(s.w.x*dt,s.w.y*dt,s.w.z*dt);s.q.premultiply(qt.setFromEuler(eu));s.l-=dt;}shells=shells.filter(s=>s.l>0);
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.l-=dt;if(p.l<=0){parts[i]=parts.at(-1);parts.pop();continue;}const d=Math.pow(p.dr,dt*60);p.vx*=d;p.vy=p.vy*d+p.gr*dt;p.vz*=d;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.s+=p.g*dt;if(p.k===0&&!p.gr){p.x+=.5*dt;p.z+=.6*dt;}if(p.k===1&&p.gr){const g=Land.at(p.x,p.z);if(p.y<g){p.y=g;p.vy*=-.35;p.vx*=.6;p.vz*=.6;}}}
 for(const l of lights)l.t=Math.max(0,l.t-dt);for(const k of[8,9])push[k].t=Math.max(0,push[k].t-dt*.35);
 shake*=Math.exp(-dt*6);hitM=Math.max(0,hitM-dt*5);
 // the fog rolls in from far to near, then swallows the robots one after another
 const on=play_&&waveT>1.2&&(left>0||robots.some(b=>!b.dead));if(versus()&&play_){fogA_=MP.fog;front=-12;}else if(on){fogA_=MP.arena?Math.max(.10,MP.fog*.6):.15;front+=(-12-front)*(1-Math.exp(-dt*1.9));}else if(state!=='menu'||CAP){fogA_=Math.max(0,fogA_-dt*.28);if(fogA_<=0)front=175;}
}
function waves(dt){waveT+=dt;const al=robots.filter(b=>!b.dead).length;if(left>0){spawnT-=dt;if(spawnT<=0&&al<Math.min(MAXR-3,3+wave)){spawn();left--;spawnT=left&&al<2?.5:rr(1.4,3);hud();}}else if(!al&&!wp.clear){wp.clear=2.8;giveAmmo(3);banner('شەپۆلا '+wave+' ب دوماهی هات','فیشەک بۆ هەمی چەکان');ev('w','c',wave);}
 if(wp.clear){wp.clear-=dt;if(wp.clear<=0){wp.clear=0;if(wave===5&&!endless){if(net.on)ev('w','win');end(true);}else{nextWave();banner('شەپۆلا '+wave,'');play('wave');ev('w','n',wave);}}}
 if(waveT<dt*1.5&&wave===1){banner('شەپۆلا ١','دوژمن ژ ناڤ مژێ دهێن');play('wave');}}
function hurt(d,by,head){if(safe>0||down>0)return;pl.hp-=d;pl.hurtT=0;shake=Math.max(shake,.25);play('hurt');pl.pitch+=rr(-.01,.02);hud();if(pl.hp<=0){pl.hp=0;if(net.on)fall(by,head);else end(false);}}
function impact(x,y,z,n){if(n==='g'){for(let i=0;i<4;i++)puff({x,y:y+.04,z,vx:rr(-.7,.7),vy:rr(.7,2.4),vz:rr(-.7,.7),s:.05,g:.55,l:rr(.35,.8),dr:.93,r:.78,G:.8,b:.83,a:.55});stamp(x,z,rr(0,6),.16,.16,2);}else{sparks(x,y,z,7,4);puff({x,y,z,vy:.4,s:.05,g:.6,l:.6,r:.35,G:.34,b:.33,a:.4});}}
function brain(b,dt,on){if(b.dead){const o=b.dead,g=b.deb;b.dead+=dt;if(o<1.1)fallPose(b,SK[face4(b)]);b.hit*=Math.exp(-dt*7);
  if(o<.7&&b.dead>=.7){const x=b.M[1].elements;play('land',panOf(b.x,b.z),Math.hypot(b.x-pl.x,b.z-pl.z));for(let i=0;i<9;i++)puff({x:x[12]+rr(-.6,.6),y:x[13]-.05,z:x[14]+rr(-.6,.6),vx:rr(-1.3,1.3),vy:rr(.2,.8),vz:rr(-1.3,1.3),s:.10,g:.7,l:rr(.5,1.1),dr:.94,r:.75,G:.77,b:.8,a:.28});}
  if(g&&g.r<3){g.v.y-=9.8*dt;g.p.addScaledVector(g.v,dt);const y=floorAt(g.p.x,g.p.z,g.p.y+.2)+.05;if(g.p.y<y){g.p.y=y;g.v.y*=-.22;g.v.x*=.5;g.v.z*=.5;g.w.multiplyScalar(.3);eu.setFromQuaternion(g.q);eu.x*=.5;eu.z+=(1.5-eu.z)*.45;g.q.setFromEuler(eu);if(Math.abs(g.v.y)<.4)g.r++;}g.q.premultiply(qt.setFromEuler(eu.set(g.w.x*dt,g.w.y*dt,g.w.z*dt)));}return;}
 b.hit*=Math.exp(-dt*7);b.heat*=Math.exp(-dt*3);if(b.still){pose(b);return;}if(b.net){puppet(b,dt);return;}
 const T=b.tg=nearest(b.x,b.z),dx=T.x-b.x,dz=T.z-b.z,d=Math.hypot(dx,dz)||1,want=Math.atan2(dx,dz)+Math.PI;let da=((want-b.yaw+Math.PI)%6.28318+6.28318)%6.28318-Math.PI;b.yaw+=clamp(da,-2.6*dt,2.6*dt);
 b.stT-=dt;if(b.stT<0){b.stT=rr(1.2,3);b.st=rr(-1,1);}if((simN+(b.sd*20|0))%20===0||b.see===undefined){v1.set(b.x,b.y+1.55,b.z);v2.set(dx,T.y+1.4-b.y-1.55,dz);const L=v2.length();v2.divideScalar(L);b.see=ray(v1,v2,L)[0]>L-.8;}
 // a robot that has not seen anyone for a while is stuck behind something: it comes in again from another side
 b.lost=b.see?0:(b.lost||0)+dt;if(on&&b.lost>12&&d>7){b.lost=0;const P=people(),c=SP.map(q=>[q,Math.min(...P.map(p=>Math.hypot(p.x-q[0],p.z-q[1])))]).filter(q=>q[1]>13).sort((a,b)=>a[1]-b[1]);if(c.length){const q=c[rnd()*Math.min(4,c.length)|0][0];b.x=q[0];b.z=q[1];b.y=floorAt(b.x,b.z,Land.at(b.x,b.z)+.3);b.see=undefined;return;}}
 let f=d>b.rng||(!b.see&&d>4)?1:d<b.rng*.55?-.7:0,s=f===1?b.st*.35:b.st;
 if(b.slide>0){b.slide-=dt;s=b.sls;f*=.3;}
 const ux=dx/d,uz=dz/d;let mx=ux*f-uz*s,mz=uz*f+ux*s;for(const o of robots)if(o!==b&&!o.dead){const ex=b.x-o.x,ez=b.z-o.z,q=Math.hypot(ex,ez);if(q<1.7&&q>.01){mx+=ex/q*(1.7-q);mz+=ez/q*(1.7-q);}}
 const ml=Math.hypot(mx,mz);if(ml>1){mx/=ml;mz/=ml;}const sp=b.sp*(d>26?1.75:1)*(b.aim>.5?.45:1)*(on?1:0),ox=b.x,oz=b.z;b.x+=mx*sp*dt;b.z+=mz*sp*dt;resolve(b,.42,b.y);const mvd=Math.hypot(b.x-ox,b.z-oz)/dt;if(on&&ml>.3&&mvd<sp*.45&&!(b.slide>0)){b.slide=1.1;b.sls=rnd()<.5?-1:1;}
 b.mv+=(clamp(mvd/1.4,0,1)-b.mv)*(1-Math.exp(-dt*6));const op=b.ph;b.ph+=mvd*dt*3.2;b.y+=(floorAt(b.x,b.z,b.y)-b.y)*(1-Math.exp(-dt*14));if(Math.floor(b.ph/Math.PI)!==Math.floor(op/Math.PI)){b.foot^=1;const q=b.foot?.12:-.12;stamp(b.x+Math.cos(b.yaw)*q,b.z-Math.sin(b.yaw)*q,b.yaw,.13,.30);play('rstep',panOf(b.x,b.z),d);}
 // aim, then a burst of three
 b.cd-=dt;if(on&&b.cd<.7&&d<48){b.aim=Math.min(1,b.aim+dt*2.4);if(b.cd<=0&&b.aim>=1){if(!b.see)b.cd=.5;else{b.burst=(b.burst||3)-1;b.cd=b.burst?.15:rr(1.8,3.6)-wave*.1;eshoot(b,d);}}}else b.aim=Math.max(0,b.aim-dt*1.5);
 pose(b);}
function eshoot(b,d){const pl=b.tg;v3.copy(b.mz);const s=.035+.02*Math.min(1,Math.hypot(pl.vx,pl.vz)/6),tx=pl.x+pl.vx*d/60*.5-v3.x,ty=pl.y+1.25-v3.y,tz=pl.z+pl.vz*d/60*.5-v3.z,L=Math.hypot(tx,ty,tz);let x=tx/L+rr(-s,s),y=ty/L+rr(-s,s)*.6,z=tz/L+rr(-s,s);const q=Math.hypot(x,y,z);ev('b',f2(v3.x),f2(v3.y),f2(v3.z),f3(x/q),f3(y/q),f3(z/q));eflash(v3.clone(),x/q,y/q,z/q);b.heat=1;}
const f2=v=>Math.round(v*100)/100,f3=v=>Math.round(v*1e4)/1e4;
function eflash(v3,x,y,z){const b=v3,d=Math.hypot(v3.x-pl.x,v3.z-pl.z);bullets.push({x:v3.x,y:v3.y,z:v3.z,dx:x,dy:y,dz:z,v:52,l:2.2});puff({k:2,x:v3.x,y:v3.y,z:v3.z,s:.42,l:.05,r:22,G:9,b:3});light(3,v3.x,v3.y,v3.z,[60,26,9],.07);play('eshot',panOf(b.x,b.z),d);}
function shoot(dt,run){const w=W_;wp.cd-=dt;wp.draw=Math.max(0,(wp.draw||0)-dt);wp.kick*=Math.exp(-dt*(w.n>1||w.scope?7:13));wp.spr*=Math.exp(-dt*6);wp.heat*=Math.exp(-dt*.8);wp.ads+=((input.ads&&!wp.rel&&!wp.draw?1:0)-wp.ads)*(1-Math.exp(-dt*(w.scope?10:13)));if(!input.fire)wp.held=0;
 if(wp.rel>0){const o=wp.rel;wp.rel-=dt;const at=t=>o>t*w.rel/1.9&&wp.rel<=t*w.rel/1.9;if(at(1.55))play('out');if(at(.75))play('in');if(at(.3))play('bolt');if(wp.rel<=0){const n=Math.min(w.mag-wp.mag,wp.res);wp.mag+=n;wp.res-=n;wp.rel=0;hud();}return;}
 if(wp.mag===0&&wp.res<=0&&wp.cd<-3){wp.res=w.mag;hud();}
 if(wp.mag===0&&wp.res>0&&wp.cd<0){reload();return;}
 if(!input.fire||wp.cd>0||!w.auto&&wp.held||run&&wp.sw>.5)return;if(wp.mag<=0){play('empty');input.fire=0;return;}
 wp.cd=w.cd;wp.held=1;wp.mag--;shots++;shotAt=performance.now();safe=0;wp.kick=Math.min(w.n>1||w.scope?2.6:1.5,wp.kick+(w.n>1||w.scope?2.4:.75));wp.heat=Math.min(1,wp.heat+.12);const s=mix(w.sp+wp.spr*(w.auto?.018:.008),w.sa,wp.ads);wp.spr=Math.min(1,wp.spr+.16);view(1);const o=eye.clone(),scoped=w.scope&&wp.ads>.8;
 muzzleW(v3);const mz=v3.clone(),fd=new V3(0,0,-1).applyQuaternion(cam.quaternion);
 if(!scoped){puff({k:2,x:mz.x,y:mz.y,z:mz.z,s:rr(.15,.23)*(w.n>1?1.5:1),l:.034,r:30,G:14,b:5});puff({k:2,x:mz.x+fd.x*.18,y:mz.y+fd.y*.18,z:mz.z+fd.z*.18,s:rr(.08,.13),l:.03,r:34,G:19,b:8});for(let i=0;i<3;i++)puff({x:mz.x,y:mz.y,z:mz.z,vx:fd.x*rr(.6,2.4)+rr(-.25,.25),vy:fd.y*2+rr(0,.4),vz:fd.z*rr(.6,2.4)+rr(-.25,.25),s:.02,g:.30,l:rr(.35,.8),dr:.93,r:.4,G:.4,b:.4,a:.13});sparks(mz.x+fd.x*.3,mz.y+fd.y*.3,mz.z+fd.z*.3,2,2);}light(0,mz.x,mz.y+.05,mz.z,[34,16,6],.05);
 const got=new Map();
 for(let i=0;i<w.n;i++){const a=rr(0,6.283),q=s*Math.sqrt(rnd()),d=new V3(Math.cos(a)*q,Math.sin(a)*q,-1).normalize().applyQuaternion(cam.quaternion);let[t,n]=ray(o,d,260);const h=hitRobot(o,d,t);
  puff({k:1,x:mz.x+d.x*3,y:mz.y+d.y*3,z:mz.z+d.z*3,vx:d.x*240,vy:d.y*240,vz:d.z*240,s:w.n>1?.006:.010,l:Math.min(.12,(h?h[0]:t)/240),dr:1,r:9,G:5,b:1.6,st:.010});
  if(h){const[q,b,k]=h,x=o.x+d.x*q,y=o.y+d.y*q,z=o.z+d.z*q;if(i<4)for(let j=0;j<3;j++)puff({x,y,z,vx:-d.x*rr(.3,1.6)+rr(-.4,.4),vy:rr(.1,.7),vz:-d.z*rr(.3,1.6)+rr(-.4,.4),s:.04,g:.7,l:rr(.25,.6),dr:.92,r:.36,G:.33,b:.29,a:.5});const fall=w.n>1?clamp(1.25-q/26,.2,1):1,g=got.get(b)||{dmg:0,head:0,d,q};g.dmg+=(k===3?w.h:k===1?w.b:w.l)*fall;if(k===3)g.head=1;got.set(b,g);}
  else if(n&&(i<5))impact(o.x+d.x*t,o.y+d.y*t,o.z+d.z*t,n);}
 for(const[b,g]of got){b.hit=1;b.hx=rr(-.5,.5);b.heat=Math.min(1,b.heat+.3);hitM=g.head?1.4:1;play('hit',panOf(b.x,b.z),g.q*.5);
  if(b.av)ev('h',b.pid,Math.round(g.dmg*w.pv),g.head);else if(b.net)ev('r',b.id,Math.round(g.dmg),g.head,f2(g.d.x),f2(g.d.z));else{b.hp-=g.dmg;if(b.hp<=0){ev('k',b.id,net.me,g.head);kill(b,g.d,g.head);}}}
 if(shells.length<38&&!scoped){rt.set(1,0,0).applyQuaternion(cam.quaternion);shells.push({p:mz.clone().addScaledVector(fd,w.id==='pistol'?-.25:-.62).addScaledVector(rt,.05),v:rt.clone().multiplyScalar(rr(1.6,2.6)).add(new V3(pl.vx,rr(1.5,2.4),pl.vz)).addScaledVector(fd,-rr(0,.7)),q:new THREE.Quaternion(rr(-1,1),rr(-1,1),rr(-1,1),1).normalize(),w:new V3(rr(-20,20),rr(-20,20),rr(-20,20)),l:5});}
 play('shot',0,0,w.snd);if(!w.auto&&w.cd>.5)setTimeout(()=>play('bolt'),w.cd*420);pl.pitch=Math.min(1.45,pl.pitch+w.rc*(1-wp.ads*.35));pl.yaw+=rr(-.0035,.0035);hud();}
const reload=()=>{if(wp.rel>0||wp.mag>=W_.mag||wp.res<=0||state!=='play'||down>0)return;wp.rel=W_.rel;};
const muzzleW=o=>{gun.g.updateMatrixWorld(true);v1.set(0,...W_.mz).applyMatrix4(gun.g.matrixWorld);// from the rifle camera to the world camera, so the flash sits on the barrel
 v1.project(wcam);v1.z=0;v1.unproject(cam);fw.set(0,0,-1).applyQuaternion(cam.quaternion);v1.sub(cam.position);v1.multiplyScalar(.62/v1.dot(fw));o.copy(cam.position).add(v1);};

// ---------- view ----------
function view(a){const f=clamp(a,0,1);eye.set(mix(pl.px,pl.x,f),mix(pl.py,pl.y,f)+1.66-pl.land*.8-(down>0?1.15:0),mix(pl.pz,pl.z,f));const sp=clamp(Math.hypot(pl.vx,pl.vz)/6.6,0,1),b=pl.bob;eye.y+=Math.sin(b*2)*.032*sp;eye.x+=Math.cos(b)*.02*sp*Math.cos(pl.yaw);
 const sx=(Math.sin(simT*61)+Math.sin(simT*37))*.5*shake,sy=(Math.sin(simT*53)+Math.sin(simT*43))*.5*shake;cam.position.copy(eye);cam.quaternion.setFromEuler(eu.set(pl.pitch+sx*.05,pl.yaw+sy*.05,Math.cos(b)*.004*sp+sy*.02));
 const A=wp.ads;const w=W_;cam.fov=mix(72+wp.sw*5,w.scope?mix(60,w.fov,sst(.7,1,A)):w.fov,A);if(cam.aspect<1)cam.fov+=14;cam.updateProjectionMatrix();wcam.fov=mix(52,40,A);wcam.updateProjectionMatrix();cam.updateMatrixWorld();wcam.position.copy(cam.position);wcam.quaternion.copy(cam.quaternion);wcam.updateMatrixWorld();
 // rifle pose
 const idle=simT*1.3,k=wp.kick,R=wp.rel>0?1-wp.rel/w.rel:0,dr=sst(0,.38,wp.draw||0),rl=sst(0,.14,R)*(1-sst(.84,1,R)),sw=wp.sw,port=cam.aspect<1?.055:0;
 const x=mix(.115-port,0,A)+Math.cos(b)*.007*sp*(1-A*.8)+clamp(wp.rx,-.03,.03)-rl*.01-sw*.035,y=-dr*.22+mix(-.125,w.ay,A)+Math.sin(b*2)*.007*sp*(1-A*.8)+Math.sin(idle)*.0016*(1-A)+clamp(wp.ry,-.02,.02)-sw*.035+rl*.02-pl.land*.2,z=mix(w.id==='pistol'?-.40:w.id==='smg'?-.35:w.i?-.30:-.36,w.az,A)+k*.024;
 v1.set(x,y,z).applyQuaternion(cam.quaternion).add(cam.position);gun.g.position.copy(v1);gun.g.quaternion.copy(cam.quaternion).multiply(qt.setFromEuler(eu.set(k*.022*(1-A*.7)+rl*.30-dr*.7-sw*.26+clamp(-wp.ry,-.03,.03),mix(.055,0,A)+rl*.18+sw*.55+clamp(wp.rx,-.05,.05)*1.5,mix(-.02,0,A)-rl*.42+sw*.18+Math.cos(b)*.012*sp*(1-A))));
 const md=sst(.16,.30,R)*(1-sst(.42,.60,R));gun.mag.position.set(-.02*md,-.30*md,.115+.06*md);gun.mag.rotation.set(-.3*md,0,.2*md);const hd=R>0?sst(.08,.18,R)*(1-sst(.62,.74,R)):0,bl=R>0?sst(.74,.80,R)*(1-sst(.88,.96,R)):0;{const H=HOLD[W_.i],mg=MAGP[W_.i];gun.L.set(-.02*bl-.02*md,(mg[0]-H.fy)*hd-.28*md+.06*bl,(mg[1]-H.fz)*hd+.05*md+.12*bl);gun.g.updateMatrixWorld(true);viewArms(gun.J,SK[1],H,gun.g.matrixWorld,cam.matrixWorld,gun.L);}
}
const tm=new M4(),zero=new M4().makeScale(0,0,0);
function sync(){const toy=LEVEL<1;for(const m of realG)m.visible=!toy;for(const m of toyG)m.visible=toy;gun.real.visible=!toy;gun.toy.visible=toy;
 const all=mates.size?[...robots,...[...mates.values()].filter(m=>m.ok&&(!m.dead||m.deb&&m.dead<8))]:robots;let row=0;const far=touch?9:15;for(const l of men)l[0].count=l[1].count=0;for(const a of arms)a.count=0;
 for(const b of all){if(row>=ROWS)break;const c=face4(b),sink=b.dead>11?(b.dead-11)*.15:0;bones(boneD,row,b,SK[c],sink);const m=men[c][Math.hypot(b.x-cam.position.x,b.z-cam.position.z)*cam.fov/72>far?1:0];m.geometry.attributes.iData.array.set([c,row,b.hit,b.av?(foe(b)?2:1):0],m.count++*4);row++;
  const a=arms[b.w]||arms[1];if(b.dead&&b.deb){tm.compose(b.deb.p,b.deb.q,ONE);tm.elements[13]-=sink;}else tm.copy(b.G);a.setMatrixAt(a.count,tm);a.geometry.attributes.iData.array.set([b.sd,0,0,0],a.count++*4);}
 gun.arms.visible=!toy;bones(boneD,ROWS,{M:gun.J},SK[1],0);U.uBones.value.needsUpdate=true;for(const l of men)for(const m of l)m.geometry.attributes.iData.needsUpdate=true;for(const a of arms){a.instanceMatrix.needsUpdate=true;a.geometry.attributes.iData.needsUpdate=true;}
 shells.forEach((s,i)=>{tm.compose(s.p,s.q,ONE);casM.setMatrixAt(i,tm);});casM.count=toy?0:shells.length;casM.instanceMatrix.needsUpdate=true;
 let n=0;for(const b of bullets){if(n>=40)break;v1.set(b.x,b.y,b.z);v2.set(b.dx,b.dy,b.dz);tm.compose(v1,qt.setFromUnitVectors(v3.set(0,0,-1),v2),ONE);bulM.setMatrixAt(n++,tm);}bulM.count=n;bulM.instanceMatrix.needsUpdate=true;
 // particles to the graphics card
 const g=partM.geometry,P=g.attributes.iP.array,VV=g.attributes.iV.array,C=g.attributes.iC.array,K=g.attributes.iK.array;let i=0;const put=(x,y,z,s,vx,vy,vz,st,r,G,b,a,k,ro)=>{if(i>=PMAX)return;P.set([x,y,z,s],i*4);VV.set([vx,vy,vz,st],i*4);C.set([r,G,b,a],i*4);K[i*2]=k;K[i*2+1]=ro;i++;};
 for(const p of parts){const f=p.l/p.m;const a=p.k===0?p.a*Math.min(1,f*1.6)*Math.min(1,(1-f)*12+.25):p.k===1?Math.min(1,f*2):f;put(p.x,p.y,p.z,p.s,p.vx,p.vy,p.vz,p.st,p.r,p.G,p.b,a,p.k,p.ro+(p.k?0:(1-f)*.7));}
 for(const b of bullets)put(b.x-b.dx*.7,b.y-b.dy*.7,b.z-b.dz*.7,.016,b.dx,b.dy,b.dz,.75,10,2.6,.7,ts<.5?.35:1,1,0);
 // a small red lamp on the vest, so that they can be found in the fog
 if(LEVEL>2)for(const b of robots)if(!b.dead){v3.set(-.11,.27,-.17).applyMatrix4(b.M[1]);v1.copy(cam.position).sub(v3).normalize();if(v1.x*-Math.sin(b.yaw)+v1.z*-Math.cos(b.yaw)>-.1){const q=sst(6,16,v3.distanceTo(cam.position));if(q>0){v3.addScaledVector(v1,.10);put(v3.x,v3.y,v3.z,.05+b.aim*.03,0,0,0,0,1.5*q,.08*q,.04*q,.6*q,4,0);};}}
 g.instanceCount=i;for(const k of['iP','iV','iC','iK'])g.attributes[k].needsUpdate=true;}
let lastBin=[1e9,0];
function bins(){if(Math.hypot(cam.position.x-lastBin[0],cam.position.z-lastBin[1])<2.5)return;lastBin=[cam.position.x,cam.position.z];const c=[0,0,0];let a=0,b=0;for(const t of trees){const d=Math.hypot(t.x-lastBin[0],t.z-lastBin[1])*Q.lk;mt.compose(v1.set(t.x,t.y,t.z),qt.setFromEuler(eu.set(0,t.a,0)),v2.setScalar(t.s));if(d<87&&c[t.k]<160)nearT[t.k].setMatrixAt(c[t.k]++,mt);if(d>62&&d<220)cards.setMatrixAt(a++,mt);if(d>180)bills.setMatrixAt(b++,mt);}nearT.forEach((m,i)=>{m.count=c[i];m.instanceMatrix.needsUpdate=true;});cards.count=a;bills.count=b;cards.instanceMatrix.needsUpdate=bills.instanceMatrix.needsUpdate=true;}

// ---------- frame ----------
const fogM=fsMat(FOGU+S.FOG_FRAG),fogI=fsMat(FOGU+S.FOGI_FRAG),aoM=fsMat(S.AO_FRAG,{uDepth:U.uDepth,uNF:U.uNF,uAs:U.uAs},true),compMat=fsMat(FR+S.COMP_FRAG,{uCol:u(null),uAO:u(null),uAOp:u(new THREE.Vector2())}),downM=fsMat(S.DOWN_FRAG,{uSrc:u(null),uPx:u(new THREE.Vector2()),uFirst:u(0)},true),upM=fsMat(S.UP_FRAG,{uSrc:u(null),uAdd:u(null),uPx:u(new THREE.Vector2())},true),finM=fsMat(S.FINAL_FRAG,{uSrc:u(null),uBloom:u(null),uExp:u(.55),uHurt:u(0)});
function render(){const L=LEVEL;U.uL.value=L;U.uT.value=simT;U.uCam.value.copy(cam.position);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();mt.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);U.uIVP.value.copy(mt).invert();cam.getWorldDirection(U.uFwd.value);const th=Math.tan(cam.fov*Math.PI/360);U.uAs.value.set(th*cam.aspect,th);
 if(L<3){U.uSunC.value.set(0,0,0);U.uAmbU.value.set(1.02,1.06,1.12);U.uAmbD.value.set(.42,.43,.44);U.uAmbH.value.set(0,0,0);if(L<1)U.uAmbU.value.set(1,1,1);}
 else{U.uSunC.value.set(...MP.sun);U.uAmbU.value.set(...MP.up);U.uAmbD.value.set(...MP.dn);U.uAmbH.value.set(...MP.hz);}
 for(let i=0;i<8;i++){const m=terrMats[i].uniforms,s=.125*2**i,c=v=>Math.floor(v/(2*s)+.5)*2*s;m.uC.value.set(c(cam.position.x),c(cam.position.z));if(i<7)terrMats[i+1].uniforms.uHC.value.copy(m.uC.value);}
 lights.forEach((l,i)=>{const k=l.t/l.m;U.uPL.value[i].set(l.x||0,l.y||0,l.z||0,L>0&&l.t>0?k:0);if(l.c)U.uPC.value[i].set(...l.c);});
 let n=0;for(let i=0;i<8;i++){const b=robots[i];b&&!b.dead?U.uPush.value[i].set(b.x,b.y+1,b.z,1.9):U.uPush.value[i].set(0,0,0,0);}for(const k of[8,9]){const p=push[k];U.uPush.value[k].set(p.x||0,p.y||0,p.z||0,p.t>0?p.r*Math.min(1,p.t*1.5):0);}
 bins();sync();flushStamps();
 const sun=U.uSun.value;
 if(L>2){const c=v1.copy(U.uFwd.value);c.y=0;c.normalize().multiplyScalar(33).add(cam.position);shCam.position.copy(c).addScaledVector(sun,170);shCam.lookAt(c);shCam.updateMatrixWorld();const px=90/Q.sh;v2.copy(c).applyMatrix4(mt.copy(shCam.matrixWorld).invert());const e=shCam.matrixWorld.elements;const ax=new V3(e[0],e[1],e[2]),ay=new V3(e[4],e[5],e[6]),da=cam.position.dot(ax)+c.clone().sub(cam.position).dot(ax),db=c.dot(ay);shCam.position.addScaledVector(ax,Math.round(da/px)*px-da).addScaledVector(ay,Math.round(db/px)*px-db);shCam.updateMatrixWorld();U.uShM.value.multiplyMatrices(shCam.projectionMatrix,mt.copy(shCam.matrixWorld).invert());
  scene.overrideMaterial=depMat;renderer.setRenderTarget(shRT);renderer.clear();renderer.render(scene,shCam);scene.overrideMaterial=null;
  if(showGun){v1.set(0,0,-.05).applyMatrix4(gun.g.matrixWorld);gun.g.updateMatrixWorld(true);v1.setFromMatrixPosition(gun.g.matrixWorld);shWCam.position.copy(v1).addScaledVector(sun,2);shWCam.lookAt(v1);shWCam.updateMatrixWorld();U.uShWM.value.multiplyMatrices(shWCam.projectionMatrix,mt.copy(shWCam.matrixWorld).invert());wscene.overrideMaterial=depMat;renderer.setRenderTarget(shWRT);renderer.clear();renderer.render(wscene,shWCam);wscene.overrideMaterial=null;}}
 U.uIsW.value=0;renderer.setRenderTarget(rtA);renderer.clear();renderer.render(scene,cam);
 if(L>1){pass(aoM,aoRT);}
 if(L>3){U.uFront.value=front;U.uFogD.value=.27*fogA_;pass(fogM,fogA);pass(fogI,fogB);}
 compMat.uniforms.uCol.value=rtA.texture;compMat.uniforms.uAO.value=aoRT.texture;compMat.uniforms.uAOp.value.set(1/aoRT.width,1/aoRT.height);snowM.visible=L>1&&MP.snow>0;
 renderer.setRenderTarget(rtB);renderer.clear();renderer.render(fx,cam);
 if(showGun){U.uIsW.value=1;renderer.clearDepth();renderer.render(wscene,wcam);U.uIsW.value=0;}
 if(L>2){let s=rtB;for(let i=0;i<5;i++){downM.uniforms.uSrc.value=s.texture;downM.uniforms.uPx.value.set(.5/s.width,.5/s.height).multiplyScalar(1);downM.uniforms.uFirst.value=i?0:1;pass(downM,bl[i]);s=bl[i];}for(let i=3;i>=0;i--){upM.uniforms.uSrc.value=s.texture;upM.uniforms.uAdd.value=bl[i].texture;upM.uniforms.uPx.value.set(1/s.width,1/s.height);pass(upM,ups[i]);s=ups[i];}finM.uniforms.uBloom.value=ups[0].texture;}
 finM.uniforms.uSrc.value=rtB.texture;finM.uniforms.uHurt.value=state==='dead'||down>0?1:clamp((55-pl.hp)/55,0,1)*.8;pass(finM,null);}
let showGun=true,noGun=false;

// ---------- HUD ----------
const fa=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
function hud(){$('am').textContent=fa(wp.mag);$('rs').textContent=fa(wp.res);$('wl').textContent=versus()?'ئارمانج':'شەپۆل';$('wv').textContent=versus()?fa(lob.goal):fa(wave)+(endless?'':' / ٥');$('kl').textContent=fa(kills);$('sc').textContent=fa(score);$('am').classList.toggle('low',wp.mag<W_.mag*.27);$('wn').textContent=W_.nm;board();}
let bT;function banner(a,b){a=fa(a);$('bn').innerHTML='';const x=document.createElement('b'),y=document.createElement('span');x.textContent=a;y.textContent=b;$('bn').append(x,y);$('bn').classList.add('on');clearTimeout(bT);bT=setTimeout(()=>$('bn').classList.remove('on'),2600);}
const LN=['سادە','مۆدێل','مادە','ڕۆناهی','مژ','تێکسچەر'];
function setLevel(n){LEVEL=n;document.querySelectorAll('[data-l]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.l===n));$('ln').textContent=LN[n];}
document.querySelectorAll('.lv').forEach(d=>{d.innerHTML=LN.map((t,i)=>`<button data-l="${i}"><b>${fa(i)}</b><span>${t}</span></button>`).join('');d.addEventListener('click',e=>{const b=e.target.closest('button');if(b)setLevel(+b.dataset.l);});});
function show(s){state=s;document.body.dataset.s=s;document.body.classList.toggle('net',net.on);if(s!=='play')document.exitPointerLock?.();Object.assign(input,{f:0,b:0,l:0,r:0,run:0,fire:0,ads:0,jump:0,mx:0,my:0});}
function end(win){const best=Math.max(store.get('best',0),score);store.set('best',best);$('et').textContent=win?'تو سەرکەفتی':'تو کەفتی';$('ed').textContent=win?'هەر پێنج شەپۆل ب دوماهی هاتن.':'دوژمن گەهشتنە تە ل شەپۆلا '+fa(wave)+'.';$('es').textContent=fa(score);$('ek').textContent=fa(kills);$('eb').textContent=fa(best);$('go').hidden=!win||net.on;if(net.on){live=false;$('ed').textContent=win?'هەر پێنج شەپۆل ب دوماهی هاتن.':'هەمی یاریکەر کەفتن.';}endUI();show(win?'win':'dead');}
const endUI=()=>{$('re').textContent=net.on?(net.host?'ڤەگەڕە ژوورێ':'چاڤەڕێی خودانێ ژوورێ بە'):'دووبارە یاری بکە';$('re').disabled=net.on&&!net.host;$('nums').hidden=net.on;$('mn4').textContent=net.on?'ژ ژوورێ دەرکەڤە':'دەستپێک';fillBoard($('fb'));};
const lock=()=>{if(touch)return;try{const p=canvas.requestPointerLock?.();p?.catch?.(()=>{});}catch(e){}};
const begin=async()=>{audioOn();lock();live=false;leave();mates.clear();if(state!=='win'&&state!=='dead'&&state!=='pause')await buildMap(sel);mode='solo';reset();show('play');};
$('st').onclick=begin;$('re').onclick=()=>net.on?(net.host&&toLobby()):begin();$('rp').onclick=begin;$('co').onclick=()=>{audioOn();show('play');lock();};$('go').onclick=()=>{endless=true;show('play');nextWave();banner('شەپۆلا '+wave,'');lock();};for(const i of['mn','mn2','mn3','mn4'])$(i).onclick=()=>quit();$('pz').onclick=()=>show('pause');
let mc=[0,0,0];const atMenu=()=>state==='menu'||state==='multi'||state==='lobby';
function menu(to='menu'){robots=[];bullets=[];parts.length=0;shells=[];down=0;document.body.classList.remove('down');mode='solo';mc=MP.arena?[SP[2][0],SP[2][1],Math.atan2(SP[2][0]-0,SP[2][1]-CZ)]:[pathX(-4)-2.6,-3,-.05];pl.x=mc[0];pl.z=mc[1];pl.y=pl.py=floorAt(pl.x,pl.z,Land.at(pl.x,pl.z)+.3);pl.px=pl.x;pl.pz=pl.z;pl.vx=pl.vz=0;pl.hp=100;wave=1;
 for(const[x,z,a]of[[.4,-13.5,.25],[-3.4,-21,-.2],[3.4,-27,.1]]){if(MP.arena){const q=mc[2],d=-z-4+3,sd=x;addRobot(mc[0]-Math.sin(q)*d+Math.cos(q)*sd,mc[1]-Math.cos(q)*d-Math.sin(q)*sd,{still:1,mv:.6,ph:x+1,aim:a>0?.4:0});}else addRobot(pathX(z)+x,z,{still:1,mv:.6,ph:x+1,aim:a>0?.4:0});}robots.forEach(pose);show(to);front=MP.arena?-12:17;fogA_=MP.arena?MP.fog:.75;}
$('vo').value=store.get('vol',80);$('vo').oninput=e=>{setVol(e.target.value/100);store.set('vol',+e.target.value);};snd.vol=$('vo').value/100;
$('se').value=store.get('sens',50);$('se').oninput=e=>store.set('sens',+e.target.value);
$('qu').value=quality;$('qu').onchange=e=>{store.set('q',+e.target.value);scale=1;setQuality(+e.target.value);};
// ---------- input ----------
const KM={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',ShiftLeft:'run',ShiftRight:'run',Space:'jump'};
addEventListener('keydown',e=>{if(e.target.matches('input,select'))return;const d=/^(Digit|Numpad)([0-5])$/.exec(e.code);if(d)setLevel(+d[2]);if(state!=='play'){if(e.code==='KeyP'&&state==='pause')$('co').click();return;}if(KM[e.code]){input[KM[e.code]]=1;e.preventDefault();}if(e.code==='KeyR')reload();if(e.code==='KeyQ')pick(W_.i+1);if(e.code==='KeyP')show('pause');});
let wh=0;addEventListener('wheel',e=>{if(state!=='play'||performance.now()-wh<130||Math.abs(e.deltaY)<4)return;wh=performance.now();pick(W_.i+(e.deltaY>0?1:-1));},{passive:true});
addEventListener('keyup',e=>{if(KM[e.code])input[KM[e.code]]=0;});
const look=(dx,dy,k=1)=>{const s=.0021*(+$('se').value/50+.08)*mix(1,W_.scope?.2:.55,wp.ads)*k;pl.yaw-=dx*s;pl.pitch=clamp(pl.pitch-dy*s,-1.45,1.45);wp.rx=clamp(wp.rx-dx*.00035,-.03,.03);wp.ry=clamp(wp.ry+dy*.00035,-.02,.02);};
let wasLock=false;const letGo=()=>Object.assign(input,{f:0,b:0,l:0,r:0,run:0,fire:0,ads:0,jump:0,mx:0,my:0});document.addEventListener('pointerlockchange',()=>{const l=document.pointerLockElement===canvas;if(!l&&wasLock&&state==='play'&&!input.fire&&!input.ads&&performance.now()-shotAt>600)show('pause');wasLock=l;});
let lx=null;addEventListener('mousemove',e=>{if(state!=='play'||touch)return;if(document.pointerLockElement===canvas)look(clamp(e.movementX,-200,200),clamp(e.movementY,-200,200));else{if(lx)look(e.clientX-lx[0],e.clientY-lx[1],1.6);lx=[e.clientX,e.clientY];}});
canvas.addEventListener('mousedown',e=>{if(state!=='play'||touch)return;if(document.pointerLockElement!==canvas&&!lx)lock();else if(document.pointerLockElement!==canvas)lock();if(e.button===0)input.fire=1;if(e.button===2)input.ads=1;});addEventListener('mouseup',e=>{if(touch)return;if(e.button===0)input.fire=0;if(e.button===2)input.ads=0;});addEventListener('contextmenu',e=>e.preventDefault());addEventListener('blur',letGo);document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')show('pause');});
if(touch){document.body.classList.add('touch');const T={};const jb=$('jb'),jk=$('jk');
 const dn=e=>{if(state!=='play')return;const id=e.target.closest('[data-k]')?.dataset.k;e.preventDefault();if(id==='rel'){reload();return;}if(id==='gun'){pick(W_.i+1);return;}if(id==='ads'){input.ads^=1;e.target.closest('[data-k]').classList.toggle('on',!!input.ads);return;}const left=!id&&e.clientX<innerWidth*.45;T[e.pointerId]={id,left,x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY};if(id==='fire')input.fire=1;if(id==='jump')input.jump=1;if(left){jb.style.left=e.clientX+'px';jb.style.top=e.clientY+'px';jb.style.opacity=1;}};
 const mv=e=>{const t=T[e.pointerId];if(!t)return;if(t.left){let x=(e.clientX-t.ox)/56,y=(e.clientY-t.oy)/56;const l=Math.hypot(x,y);input.run=y<-.95?1:0;if(l>1){x/=l;y/=l;}input.mx=x;input.my=y;jk.style.transform=`translate(${x*40}px,${y*40}px)`;}else look(e.clientX-t.x,e.clientY-t.y,2.6);t.x=e.clientX;t.y=e.clientY;};
 const up=e=>{const t=T[e.pointerId];if(!t)return;delete T[e.pointerId];if(t.id==='fire')input.fire=0;if(t.id==='jump')input.jump=0;if(t.left){input.mx=input.my=input.run=0;jb.style.opacity=.35;jb.style.left=jb.style.top='';jk.style.transform='';}};
 for(const el of[canvas,$('tc')]){el.addEventListener('pointerdown',dn);}addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up);}

// ---------- friends ----------
// Each browser moves its own player and decides when that player is hit; the host's browser moves the robots and keeps the rules.
const mates=new Map(),MODES={coop:'هەمی دژی دوژمنان',ffa:'هەرکەس دژی هەمیان',team:'تیمێ شین دژی تیمێ سۆر'},GOALS=[5,10,15,25];
let lob={ph:'lobby',map:0,mode:'ffa',goal:10,gid:0,tm:{},win:''},live=false,hostId='',sel=0,sendN=0,curG=0;
const foe=m=>mode==='ffa'||mode==='team'&&m.tm!==team,num=(v,a,b,d=0)=>{v=+v;return Number.isFinite(v)?clamp(v,a,b):d;},myName=()=>($('nm').value.trim()||'یاریکەر').slice(0,14);
const nameOf=id=>id===net.me?myName():mates.get(id)?.nm||'یاریکەر';
function mate(id){let m=mates.get(id);if(!m){m={av:1,pid:id,ok:false,x:0,y:0,z:0,tx:0,ty:0,tz:0,vx:0,vz:0,yaw:0,tyaw:0,el:0,hp:100,ph:rr(0,6),sd:rnd(),mv:0,aim:0,hit:0,hx:0,heat:0,burst:0,foot:0,dead:0,kills:0,deaths:0,shots:-1,hot:9,tm:0,nm:'',w:0,...joints()};mates.set(id,m);}return m;}
net.onPacket=(id,d,E)=>{if(!mates.has(id)&&mates.size>=11)return;const m=mate(id),p=Array.isArray(d.p)?d.p:[],nw=!m.nm;m.nm=String(d.nm||'یاریکەر').replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,14)||'یاریکەر';
 if(!net.host&&d.h&&typeof d.h==='object'&&(!hostId||hostId===id)){hostId=id;hostSays(d.h);}
 const ok=live&&d.g===curG&&p.length>9;if(ok){const px=m.tx,pz=m.tz;m.tx=num(p[0],-40,40);m.ty=num(p[1],-60,60);m.tz=num(p[2],-125,15);m.tyaw=num(p[3],-1e4,1e4);m.el=num(p[4],-1.5,1.5);m.w=num(p[5],0,WPN.length-1)|0;m.hp=num(p[6],0,100);m.kills=num(p[8],0,999)|0;m.deaths=num(p[9],0,999)|0;
  if(!m.ok||Math.hypot(m.tx-m.x,m.tz-m.z)>6){m.x=m.tx;m.y=m.ty;m.z=m.tz;m.yaw=m.tyaw;}
  const sh=num(p[10],0,1e9);if(m.shots>=0&&sh>m.shots&&m.ok&&!m.dead)theirShot(m);m.shots=sh;if(p[7]){if(!m.dead&&m.ok){pose(m);kill(m,{x:0,z:0},0,false);}else if(!m.dead){m.dead=9;m.deb=null;}}else if(m.dead){m.dead=0;m.deb=null;}}
 if(m.ok!==ok){m.ok=ok;board();}if(nw||state==='lobby')lobbyUI();
 if(ok)for(const e of E)heard(id,m,e);else if(live&&id===hostId)for(const e of E)if(e[0]==='w')heard(id,m,e);
 if(net.host&&d.h===undefined&&lob.tm[id]===undefined){const c=[0,0];for(const k of[net.me,...mates.keys()])if(lob.tm[k]!==undefined)c[lob.tm[k]]++;lob.tm[id]=c[1]<c[0]?1:0;lobbyUI();}
 m.tm=lob.tm[id]?1:0;};
function heard(id,m,e){const k=e[0],H=id===hostId;
 if(k==='h'){if(e[1]===net.me&&versus()&&foe(m)&&live)hurt(num(e[2],0,330),id,!!e[3]);}
 else if(k==='d'){if(versus()){const by=String(e[1]);feed(by&&by!==id?nameOf(by):'',m.nm,!!e[2]);if(by===net.me)credit(!!e[2]);}else feed('',m.nm,false);}
 else if(k==='r'&&net.host&&mode==='coop'){const b=robots.find(b=>b.id===e[1]&&!b.dead);if(!b)return;b.hp-=num(e[2],0,700);b.hit=1;b.hx=rr(-.5,.5);if(b.hp<=0){ev('k',b.id,id,e[3]?1:0);kill(b,{x:num(e[4],-1,1),z:num(e[5],-1,1)},!!e[3],false);}}
 else if(!H||net.host)return;
 else if(k==='k'){const b=robots.find(b=>b.id===e[1]&&!b.dead);if(b)kill(b,{x:0,z:0},!!e[3],e[2]===net.me);else if(e[2]===net.me)credit(!!e[3]);}
 else if(k==='b'){const q=e.slice(1,7).map(v=>num(v,-200,200));if(q.length===6)eflash(new V3(q[0],q[1],q[2]),q[3],q[4],q[5]);}
 else if(k==='w'){if(e[1]==='c'){giveAmmo(3);banner('شەپۆلا '+num(e[2],1,99)+' ب دوماهی هات','فیشەک بۆ هەمی چەکان');hud();}else if(e[1]==='n'){banner('شەپۆلا '+num(e[2],1,99),'');play('wave');}else if((e[1]==='win'||e[1]==='lose')&&live)end(e[1]==='win');}}
function hostSays(h){const md=MODES[h.mode]?h.mode:'ffa';lob={ph:['lobby','play','over'].includes(h.ph)?h.ph:'lobby',map:num(h.map,0,MAPS.length-1)|0,mode:md,goal:num(h.goal,1,99,10)|0,gid:num(h.gid,0,1e9)|0,tm:h.tm&&typeof h.tm==='object'?h.tm:{},win:String(h.win??'')};team=lob.tm[net.me]?1:0;
 if(lob.ph==='play'&&curG!==lob.gid){curG=lob.gid;startMatch();return;}
 if(lob.ph==='lobby'&&(live||state==='win'||state==='dead')){live=false;menu('lobby');lobbyUI();}
 if(lob.ph==='over'&&live)over();
 if(live&&mode==='coop'&&Array.isArray(h.w)){const w=num(h.w[0],1,99)|0;if(w!==wave||left!==h.w[1]){wave=w;left=num(h.w[1],0,99)|0;hud();}waveT=num(h.w[2],0,9999);
  if(Array.isArray(h.r)){const on=new Set();for(const q of h.r.slice(0,MAXR)){if(!Array.isArray(q))continue;const i=num(q[0],0,1e9);on.add(i);let b=robots.find(b=>b.id===i);if(b?.dead)continue;const x=num(q[1],-40,40),z=num(q[2],-125,15);if(!b){addRobot(x,z,{id:i,net:1,y:floorAt(x,z,Land.at(x,z)+.3)});b=robots.at(-1);}b.tx=x;b.tz=z;b.tyaw=num(q[3],-1e4,1e4);b.taim=num(q[4],0,1);b.off=0;}for(const b of robots)if(b.net&&!b.dead&&!on.has(b.id)&&++b.off>25)kill(b,{x:0,z:0},0,false);}}}
const turn=(a,b,k)=>{const d=((b-a+Math.PI)%6.28318+6.28318)%6.28318-Math.PI;return a+d*k;};
function glide(b,dt){const k=1-Math.exp(-dt*13),ox=b.x,oz=b.z;b.x+=(b.tx-b.x)*k;b.z+=(b.tz-b.z)*k;b.yaw=turn(b.yaw,b.tyaw,k);const v=Math.hypot(b.x-ox,b.z-oz)/dt;b.vx=(b.x-ox)/dt;b.vz=(b.z-oz)/dt;b.mv+=(clamp(v/1.6,0,1)-b.mv)*(1-Math.exp(-dt*7));const o=b.ph;b.ph+=v*dt*2.8;return Math.floor(b.ph/Math.PI)!==Math.floor(o/Math.PI);}
const foots=(b)=>{b.foot^=1;const q=b.foot?.12:-.12;stamp(b.x+Math.cos(b.yaw)*q,b.z-Math.sin(b.yaw)*q,b.yaw,.13,.30);play('rstep',panOf(b.x,b.z),Math.hypot(b.x-pl.x,b.z-pl.z));};
function puppet(b,dt){b.tg=nearest(b.x,b.z);if(glide(b,dt))foots(b);b.y+=(floorAt(b.x,b.z,b.y)-b.y)*(1-Math.exp(-dt*14));b.aim+=((b.taim||0)-b.aim)*(1-Math.exp(-dt*9));pose(b);}
function friend(m,dt){if(m.dead){if(m.deb&&m.dead<14)brain(m,dt,false);return;}m.hit*=Math.exp(-dt*7);m.heat*=Math.exp(-dt*3);m.hot+=dt;if(glide(m,dt)&&Math.abs(m.y-Land.at(m.x,m.z))<.6)foots(m);m.y+=(m.ty-m.y)*(1-Math.exp(-dt*16));m.aim+=((m.hot<1.5?1:0)-m.aim)*(1-Math.exp(-dt*12));pose(m);}
function theirShot(m){m.hot=0;m.heat=1;m.aim=1;const w=WPN[m.w],p=m.mz.clone(),c=Math.cos(m.el),d=new V3(-Math.sin(m.yaw)*c,Math.sin(m.el),-Math.cos(m.yaw)*c);const[t,n]=ray(p,d,140);puff({k:2,x:p.x,y:p.y,z:p.z,s:.38,l:.05,r:26,G:13,b:5});light(3,p.x,p.y,p.z,[40,20,8],.06);puff({k:1,x:p.x+d.x,y:p.y+d.y,z:p.z+d.z,vx:d.x*200,vy:d.y*200,vz:d.z*200,s:.010,l:Math.min(.14,t/200),dr:1,r:9,G:5,b:1.6,st:.012});if(n)impact(p.x+d.x*t,p.y+d.y*t,p.z+d.z*t,n);play('shot',panOf(m.x,m.z),Math.hypot(m.x-pl.x,m.z-pl.z),w.snd);}
function netStep(dt){if(down>0&&live){down-=dt;$('dn').textContent=fa(Math.max(1,Math.ceil(down)));if(down<=0)respawn();}
 if(net.host&&live){if(mode==='coop'){if(down>0&&![...mates.values()].some(m=>m.ok&&!m.dead)){ev('w','lose');end(false);}}else{const w=winner();if(w!==null){lob.ph='over';lob.win=String(w);over();}}}
 if(live&&simN%30===0)board();
 if(++sendN%3)return;const o={nm:myName(),g:live?curG:0,p:[f2(pl.x),f2(pl.y),f2(pl.z),f2(pl.yaw%6.28318),f2(pl.pitch),W_.i,Math.round(pl.hp),down>0?1:0,kills,deaths,shots]};
 if(net.host){o.h={ph:lob.ph,map:lob.map,mode:lob.mode,goal:lob.goal,gid:lob.gid,tm:lob.tm,win:lob.win};if(live&&mode==='coop'){o.h.w=[wave,left,f2(waveT)];o.h.r=robots.filter(b=>!b.dead).map(b=>[b.id,f2(b.x),f2(b.z),f2(b.yaw%6.28318),f2(b.aim)]);}}send(o);}
const table=()=>[{id:net.me,nm:myName(),kills,deaths,tm:team,me:1},...[...mates].filter(([,m])=>m.ok).map(([id,m])=>({id,nm:m.nm,kills:m.kills,deaths:m.deaths,tm:m.tm}))].sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths);
const sums=()=>table().reduce((a,p)=>(a[p.tm]+=p.kills,a),[0,0]);
function winner(){if(mode==='team'){const s=sums();return s[0]>=lob.goal?0:s[1]>=lob.goal?1:null;}const t=table()[0];return t.kills>=lob.goal?t.id:null;}
function over(){live=false;const w=lob.win,win=mode==='team'?+w===team:w===net.me;$('et').textContent=win?'تو سەرکەفتی':'تو نەسەرکەفتی';$('ed').textContent=mode==='team'?'تیمێ '+(+w?'سۆر':'شین')+' سەرکەفت.':nameOf(w)+' سەرکەفت.';$('go').hidden=true;endUI();show(win?'win':'dead');}
function fall(by,head){deaths++;down=versus()?3:8;wp.rel=0;ev('d',by||'',head?1:0);feed(by?nameOf(by):'',myName(),head);$('dt').textContent=by?nameOf(by)+' تو کوشتی':'تو کەفتی';document.body.classList.add('down');hud();}
function respawn(){const P=[...mates.values()].filter(m=>m.ok&&!m.dead&&(!versus()||foe(m))),q=s=>Math.min(99,...P.map(p=>Math.hypot(p.x-s[0],p.z-s[1])));const S=SP.map(s=>[s,q(s)]).sort((a,b)=>versus()?b[1]-a[1]:a[1]-b[1]);putMe(S[versus()?Math.random()*3|0:1][0]);hud();}
async function startMatch(){try{const g=curG;live=false;await buildMap(lob.map);if(!net.on||g!==curG){menu(net.on?'lobby':'multi');if(lost)note(lost);lost='';if(net.on&&lob.ph==='play'){curG=lob.gid;startMatch();}return;}mode=lob.mode;team=lob.tm[net.me]?1:0;for(const m of mates.values()){m.ok=false;m.dead=0;m.deb=null;m.shots=-1;}kills=score=0;reset();const L=[net.me,...mates.keys()].sort();let i=L.indexOf(net.me);if(mode==='team'){const T=L.filter(k=>(lob.tm[k]?1:0)===team);i=T.indexOf(net.me)*2+team;}if(mode!=='coop'||MP.arena)putMe(SP[(mode==='coop'?i*2:i)%SP.length]);else{pl.x+=i*1.3;pl.px=pl.x;resolve(pl,.36,pl.y);}
 if(net.host||mode!=='coop'){}else{robots=[];left=0;}live=true;$('fd').textContent='';show('play');if(versus())banner(MODES[mode],(mode==='team'?'ئێکەم تیمێ':'ئێکەم کەسێ')+' بگەهیتە '+fa(lob.goal)+' کوشتنان');lock();}catch(e){console.error(e);window.fail=e.stack;}}
const toLobby=()=>{live=false;lob.ph='lobby';menu('lobby');lobbyUI();};
function quit(){live=false;leave();mates.clear();hostId='';curG=0;menu();}
net.onLeave=id=>{const m=mates.get(id);mates.delete(id);delete lob.tm[id];if(id===hostId){net.onError('lost');return;}if(m&&net.on){if(live)feed('',m.nm+' دەرکەفت',false,1);board();lobbyUI();}};
const ERR={code:'کۆد 5 پیت و ژمارەنە.',nohost:'چ ژوور ب ڤی کۆدی نینن. کۆدی تەماشە بکە، و خودانێ ژوورێ دڤێت ل ناڤ بیت.',taken:'ئەڤ کۆدە یێ هاتیە گرتن. جارەکا دی چێکە.',broker:'نەشیا بگەهیتە خزمەتگوزاریا پێکڤەگرێدانێ. ئینتەرنێتێ تەماشە بکە و جارەکا دی تاقی بکە.',connect:'گرێدان د ناڤبەرا هەوە دا چێنەبوو. هندەک تۆڕ ڕێکێ نادەن؛ تۆڕەکا دی یان داتایا موبایلێ تاقی بکە.',room:'ل ڤێرە یاریا ب هەڤالان ڤەنابیت. دڤێت ب ئەکاونتێ Claude چووبییە ژوور و پەڕە ب تە هاتبیتە پارڤەکرن.',lost:'گرێدان ب ژوورێ ڕا نەما.',full:'ژوور تژییە: 8 یاریکەر.',load:'پشکا پێکڤەگرێدانێ ڤەنەبوو. ئینتەرنێتێ تەماشە بکە.'};
net.onError=k=>{if(!net.on)return;const s=state;live=false;leave();mates.clear();hostId='';curG=0;if(s==='load'){lost=k;return;}menu('multi');note(k);};let lost='';
const note=k=>{$('er').textContent=k?ERR[k]||ERR.connect:'';};
let busy=false;async function enter(host){if(busy)return;audioOn();store.set('nm',$('nm').value.trim().slice(0,14));const code=host?newCode():cleanCode($('cd').value);if(code.length!==5){note('code');return;}busy=true;note('');$('er').textContent='پێکڤەگرێدان…';hostId='';curG=0;mates.clear();lob={ph:'lobby',map:sel,mode:lob.mode,goal:lob.goal,gid:0,tm:{},win:''};
 try{await join(code,host);if(host){hostId=net.me;lob.tm[net.me]=0;}else for(let i=0;i<80&&!hostId;i++)await new Promise(r=>setTimeout(r,100));if(!hostId){leave();throw new Error('nohost');}note('');if(state==='multi'){show('lobby');lobbyUI();}}catch(e){note(e.message);}busy=false;}
$('mk').onclick=()=>enter(true);$('jn').onclick=()=>enter(false);$('cd').onkeydown=e=>{if(e.key==='Enter')enter(false);};$('mu').onclick=()=>{menu('multi');note('');};$('nm').value=store.get('nm','');
$('sg').onclick=()=>{if(!net.host||state!=='lobby')return;audioOn();lock();lob.gid++;lob.ph='play';lob.win='';curG=lob.gid;startMatch();};
$('cp').onclick=async()=>{const t=inArtifact()?net.code:location.href.split('#')[0]+'#'+net.code;try{await navigator.clipboard.writeText(t);$('cp').textContent='هاتە کۆپیکرن';}catch(e){$('cp').textContent=net.code;}setTimeout(()=>$('cp').textContent=inArtifact()?'کۆدی کۆپی بکە':'لینکی کۆپی بکە',1800);};
function lobbyUI(){if(!net.on)return;const H=net.host;$('ro').textContent=net.code;$('cp').textContent=inArtifact()?'کۆدی کۆپی بکە':'لینکی کۆپی بکە';const L=$('pl');L.textContent='';for(const id of[net.me,...mates.keys()]){const d=document.createElement('li');d.textContent=nameOf(id)+(id===net.me?' (تو)':'')+(id===hostId?' · خودانێ ژوورێ':'');if(lob.mode==='team')d.className=lob.tm[id]?'t1':'t0';if(H&&lob.mode==='team'){const b=document.createElement('button');b.textContent='تیمی بگوهۆڕە';b.className='sm';b.onclick=()=>{lob.tm[id]=lob.tm[id]?0:1;team=lob.tm[net.me]?1:0;lobbyUI();};d.append(b);}L.append(d);}
 $('sg').hidden=!H;$('wt').hidden=H;$('sg').disabled=lob.mode!=='coop'&&!mates.size;$('sg').textContent=$('sg').disabled?'چاڤەڕێی هەڤالان…':'دەست پێ بکە';marks();}
const marks=()=>{const net_=net.on;document.querySelectorAll('[data-m]').forEach(b=>{b.setAttribute('aria-pressed',+b.dataset.m===(net_?lob.map:sel));b.disabled=net_&&!net.host;});document.querySelectorAll('[data-g]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.g===lob.mode);b.disabled=!net.host;});document.querySelectorAll('[data-n]').forEach(b=>{b.setAttribute('aria-pressed',+b.dataset.n===lob.goal);b.disabled=!net.host;});$('gl').hidden=lob.mode==='coop';};
document.querySelectorAll('.maps').forEach(d=>{d.innerHTML=MAPS.map((m,i)=>`<button data-m="${i}" class="m-${m.id}"><b>${m.name}</b><span>${m.info}</span></button>`).join('');d.onclick=e=>{const b=e.target.closest('button');if(!b)return;sel=+b.dataset.m;if(net.host)lob.map=sel;marks();};});
$('md').innerHTML=Object.entries(MODES).map(([k,t])=>`<button data-g="${k}">${t}</button>`).join('');$('md').onclick=e=>{const b=e.target.closest('button');if(b&&net.host){lob.mode=b.dataset.g;lobbyUI();}};
$('gs').innerHTML=GOALS.map(n=>`<button data-n="${n}">${fa(n)}</button>`).join('');$('gs').onclick=e=>{const b=e.target.closest('button');if(b&&net.host){lob.goal=+b.dataset.n;marks();}};marks();
function fillBoard(el){el.textContent='';el.hidden=!net.on;if(!net.on)return;if(mode==='team'){const s=sums(),d=document.createElement('p');d.textContent='شین '+fa(s[0])+' - '+fa(s[1])+' سۆر';el.append(d);}for(const p of table()){const d=document.createElement('div'),a=document.createElement('span'),b=document.createElement('b');a.textContent=p.nm;b.textContent=fa(p.kills)+' / '+fa(p.deaths);if(p.me)d.className='me';if(mode==='team')d.classList.add('t'+p.tm);d.append(a,b);el.append(d);}}
function board(){if(net.on)fillBoard($('bd'));}
function feed(a,b,head,plain){const d=document.createElement('div');d.textContent=plain?b:a?`${a} ${head?'سەرێ':''} ${b} کوشت`.replace(/  +/g,' '):b+' کەفت';if(a&&head)d.textContent=`${a} ب سەری ${b} کوشت`;$('fd').prepend(d);while($('fd').children.length>4)$('fd').lastChild.remove();setTimeout(()=>d.remove(),5000);}
const tagEl=new Map();function tags(){for(const[id,e]of tagEl)if(!mates.has(id)){e.remove();tagEl.delete(id);}if(!mates.size)return;for(const[id,m]of mates){let e=tagEl.get(id);if(!e){e=document.createElement('div');e.className='tag';$('tg').append(e);tagEl.set(id,e);}const on=m.ok&&!m.dead&&!foe(m)&&state==='play';if(on)v1.set(m.x,m.y+2.15,m.z).project(cam);if(!on||v1.z>1){e.hidden=true;continue;}e.hidden=false;if(e.textContent!==m.nm)e.textContent=m.nm;e.style.transform=`translate(${(v1.x*.5+.5)*(CAP?CAP.w:innerWidth)}px,${(-v1.y*.5+.5)*(CAP?CAP.h:innerHeight)}px) translate(-50%,-100%)`;}}
// a hidden tab gets no frames: keep the match going for the others
setInterval(()=>{if(document.hidden&&net.on&&state!=='load')for(let i=0;i<60;i++)step(DT);},1000);

// ---------- loop ----------
let last=0,acc=0,ftN=0,ftT=0,bad=0,lostGL=false;
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lostGL=true;store.set('q',0);leave();$('load').innerHTML='<p>کارتا گرافیکێ ڕاوەستیا، چونکی یاری ل سەر ڤی ئامیرێ گران بوو. پەڕێ نوی بکە؛ یاری دێ ب کوالێتیا سڤک ڤەبیت.</p>';state=document.body.dataset.s='load';document.exitPointerLock?.();});
// one broken frame must not stop the game: clear what flies about and go on
function frame(t){try{tickFrame(t);bad=Math.max(0,bad-.02);}catch(e){console.error(e);bullets=[];shells=[];parts.length=0;acc=0;if(++bad>20&&!lostGL){bad=-1e9;$('load').innerHTML='<p>ئاریشەیەک چێبوو: <span dir="ltr"></span></p><p>پەڕێ نوی بکە.</p>';$('load').querySelector('span').textContent=String(e.message);state=document.body.dataset.s='load';}}}
function setQuality(q){quality=q;Q=QS[q];$('qu').value=q;setFog();resize();lastBin=[1e9,0];snowM.geometry.instanceCount=Q.snow;shRT.setSize(Q.sh,Q.sh);}
function tickFrame(t){requestAnimationFrame(frame);const real=Math.min(.1,(t-last)/1000||0);last=t;if(document.hidden)return;
 if(state==='load')return;if(state==='pause'&&!net.on){return void(needPaint&&draw(1));}
 acc+=real;let n=0;while(acc>=DT&&n<5){step(DT*ts);acc-=DT;n++;}if(n===5)acc=0;draw(acc/DT);
 // keep it smooth: lower the resolution when frames take too long, raise it when there is room
 ft+=(real*1000-ft)*(real>.06?.2:.08);ftT+=real;if((++ftN>110||ft>40&&ftN>4&&ftT>.8)&&state==='play'){ftN=0;ftT=0;const o=scale;if(ft>40&&quality>0&&scale<=.75){ft=20;setQuality(quality-1);return;}if(ft>24&&scale>.4)scale=Math.max(.4,scale-(ft>40?.25:.12));else if(ft<13&&scale<1&&++calm>3){calm=0;scale=Math.min(1,scale+.1);}if(o!==scale)resize();}}
const needPaint=true;
function draw(a){wp.rx*=.88;wp.ry*=.88;const mn=atMenu(),scp=W_.scope&&wp.ads>.8&&state==='play'&&!(down>0);showGun=!mn&&state!=='dead'&&!(down>0)&&!scp&&!noGun;$('scope').hidden=!scp;if(mn){pl.yaw=mc[2]+Math.sin(simT*.12)*.05;pl.pitch=.035;pl.x=pl.px=mc[0]+Math.sin(simT*.09)*.35;}view(a);tags();if(mn){cam.fov=cam.aspect<1?66:50;cam.updateProjectionMatrix();}render();
 $('hp').style.width=pl.hp+'%';const hm=$('hm');hm.style.opacity=Math.min(1,hitM);hm.classList.toggle('hd',hitM>1);$('cr').style.opacity=down>0?0:1-wp.ads*1.2-wp.sw;$('cr').style.setProperty('--g',5+(W_.n>1?22:W_.scope?16:0)+wp.spr*13+Math.hypot(pl.vx,pl.vz)*1.1+'px');$('rl').hidden=!wp.rel;windLevel(.05+.05*fogA_);}

(async()=>{try{U.uLK.value=Q.lk;setFog();resize();addEventListener('resize',()=>resize());setLevel(5);await build();
 $('lb').style.width='100%';for(const l of[0,5])if(!CAP){LEVEL=l;menu();draw(1);}setLevel(5);const hc=cleanCode(location.hash.slice(1));if(hc.length===5&&!CAP){$('cd').value=hc;menu('multi');}else menu();
 if(CAP){window.G={pick,buildMap,WPN,MAPS,mates,net,lob:()=>lob,SP:()=>SP,down:()=>down,ray,floorAt,spots,mode:m=>{mode=m;},mate,step,draw,render,setLevel,reset,show,input,pl,wp,cam,wcam,gun,robots:()=>robots,addRobot,kill,pose,setSun,bullets,Land,COL,SK,info:()=>renderer.info.render,resetInfo:()=>renderer.info.reset(),st:()=>({state,wave,left,kills,score,hp:pl.hp,ts,front,fogA_,parts:parts.length,simT}),fog:(a,f)=>{fogA_=a;front=f;},slowmo:v=>{slow=v;},addBullet:b=>bullets.push(b),THREE,gun_:v=>{noGun=!v;},U,reload};}
 else requestAnimationFrame(frame);window.T={pl,wp,mates,input,net,lob:()=>lob,st:()=>({state,live,mode,wave,left,kills,deaths,hp:pl.hp,down}),robots:()=>robots,hurt,face:(x,y,z)=>{const dx=x-pl.x,dz=z-pl.z;pl.yaw=Math.atan2(-dx,-dz);pl.pitch=Math.atan2(y-pl.y-1.66,Math.hypot(dx,dz));}};window.ready=1;
}catch(e){console.error(e);$('load').innerHTML='<p>یاری ڤەنەبوو: '+String(e.message).replace(/[<&]/g,'')+'</p>';window.fail=e.stack;}})();
