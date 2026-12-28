// Playing together. Two ways to reach friends, one packet format:
//  - on a normal web page: PeerJS (WebRTC). The host's browser is the centre, a free public broker only introduces the players.
//  - inside a claude.ai artifact: the page's own `room`, because WebRTC is blocked there.
// Every packet carries the sender's whole state and its events of the last moments, so a lost packet does no harm.
export const net={on:false,host:false,me:'',code:'',via:'',onPacket(){},onLeave(){},onError(){}};
let peer=null,conns=new Map(),hostC=null,room=null,seq=0,evs=[],seen=new Map(),alive=new Set();
const ABC='abcdefghjkmnpqrstuvwxyz23456789',PRE='chiya-game-war-';
export const newCode=()=>[...crypto.getRandomValues(new Uint8Array(5))].map(v=>ABC[v%ABC.length]).join('');
export const cleanCode=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,5);
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('load'));document.head.append(s);});
const late=(p,ms,e)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error(e)),ms))]);
export const inArtifact=()=>!!(window.claude&&window.claude.use);
export const ev=(...a)=>{evs.push([++seq,performance.now(),a]);};
function take(id,d){if(!net.on||id===net.me||!d||typeof d!=='object')return;let s=seen.get(id);if(!s||s.run!==d.run)seen.set(id,s={run:d.run,n:-1,e:Array.isArray(d.e)&&d.e.length&&!s?d.e.at(-1)[0]:0});
 if(!(d.n>s.n))return;s.n=d.n;alive.add(id);const E=[];if(Array.isArray(d.e))for(const x of d.e.slice(0,60))if(Array.isArray(x)&&x[0]>s.e&&Array.isArray(x[1])){s.e=x[0];E.push(x[1]);}net.onPacket(id,d,E);}
const gone=id=>{if(!alive.delete(id))return;seen.delete(id);net.onLeave(id);};
let N=0,RUN=0;
export function send(state){if(!net.on)return;const t=performance.now();evs=evs.filter(e=>t-e[1]<700);const d={...state,n:++N,run:RUN,e:evs.slice(-40).map(e=>[e[0],e[2]])};
 if(room){room.presence({d}).catch(()=>{});return;}
 if(net.host)relay(net.me,d);else if(hostC?.open&&(hostC.dataChannel?.bufferedAmount||0)<65536)hostC.send(d);}
const relay=(id,d,x)=>{for(const[k,c]of conns)if(k!==x&&c.open&&(c.dataChannel?.bufferedAmount||0)<65536)c.send([id,d]);};
export async function join(code,host){leave();code=cleanCode(code);if(code.length!==5)throw new Error('code');RUN=Math.random()*1e9|0;N=0;seq=0;evs=[];
 if(inArtifact()){const r=await late(window.claude.use('room'),12000,'room');if(!r)throw new Error('room');
  room=await late(r.join('g-'+code),12000,'room');net.via='room';const R=room;
  R.onPeers(c=>{if(room!==R)return;for(const p of c.peers)if(p.sameTab)net.me=p.peer;for(const p of[...c.joined,...c.updated])if(!p.sameTab)take(p.peer,p.presence.d);for(const p of c.left)gone(p.peer);},()=>{if(room===R)net.onError('lost');});
  for(let i=0;i<50&&!net.me;i++)await new Promise(r=>setTimeout(r,100));if(!net.me){leave();throw new Error('room');}
 }else{if(!window.Peer)await script('https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js');net.via='peer';const o=window.__peer||{};
  peer=host?new window.Peer(PRE+code,o):new window.Peer(o);const P=peer;
  await late(new Promise((ok,no)=>{P.on('open',ok);P.on('error',e=>no(new Error(e.type==='unavailable-id'?'taken':'broker')));}),15000,'broker').catch(e=>{leave();throw e;});net.me=P.id;
  P.on('disconnected',()=>{if(peer===P&&!P.destroyed)setTimeout(()=>{try{P.reconnect();}catch(e){}},1500);});
  if(host)P.on('connection',c=>{if(conns.size>=7){c.on('open',()=>{c.send(['full']);setTimeout(()=>c.close(),500);});return;}
   c.on('open',()=>conns.set(c.peer,c));c.on('data',d=>{if(!conns.has(c.peer))return;take(c.peer,d);relay(c.peer,d,c.peer);});const bye=()=>{if(conns.get(c.peer)===c){conns.delete(c.peer);gone(c.peer);for(const q of conns.values())if(q.open)q.send(['x',c.peer]);}};c.on('close',bye);c.on('error',bye);c.on('iceStateChanged',s=>{if(s==='failed'||s==='closed')bye();});});
  else{const c=hostC=P.connect(PRE+code,{reliable:true,serialization:'json'});
   await late(new Promise((ok,no)=>{c.on('open',ok);c.on('error',()=>no(new Error('nohost')));P.on('error',e=>no(new Error(e.type==='peer-unavailable'?'nohost':'connect')));}),15000,'connect').catch(e=>{leave();throw e;});
   c.on('data',m=>{if(!Array.isArray(m)||hostC!==c)return;if(m[0]==='full'){net.onError('full');}else if(m[0]==='x')gone(String(m[1]));else take(String(m[0]),m[1]);});const lost=()=>{if(hostC===c)net.onError('lost');};c.on('close',lost);c.on('iceStateChanged',s=>{if(s==='failed')lost();});}}
 net.on=true;net.host=!!host;net.code=code;
 if(room)for(const p of room.peers())if(!p.sameTab)take(p.peer,p.presence.d);}
export function leave(){net.on=net.host=false;const r=room,p=peer;room=peer=hostC=null;conns=new Map();seen=new Map();alive=new Set();net.me=net.code='';try{r?.leave();p?.destroy();}catch(e){}}
addEventListener('pagehide',()=>{if(peer)leave();});
