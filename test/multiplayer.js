// Three players in one headless browser. npm i --no-save peer peerjs three@0.170.0, then: THREE_JS=node_modules/three/build/three.module.js node test/multiplayer.js room|peer ffa|team|coop
const{chromium}=require('playwright');const[via,mode]=process.argv.slice(2);
const ok=(c,t,x='')=>{console.log(c?'ok  ':'FAIL',t,x);if(!c)process.exitCode=1;};
(async()=>{let srv;if(via==='peer'){const{PeerServer}=require('peer');srv=PeerServer({port:9000+mode.charCodeAt(0),path:'/',host:'127.0.0.1'});}
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-features=WebRtcHideLocalIpsWithMdns']});const cx=await b.newContext();
await cx.route('**/three.module.js',r=>r.fulfill({path:process.env.THREE_JS,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));await cx.route('**/fonts.g*/**',r=>r.abort());await cx.route('**/peerjs.min.js',r=>r.fulfill({path:require('path').join(__dirname,'../node_modules/peerjs/dist/peerjs.min.js'),contentType:'text/javascript'}));
await cx.addInitScript(`window.__cap={w:320,h:180,q:0,tex:64,msaa:0,fog:[96,54,48],ft:[8,6]};window.__peer={host:'127.0.0.1',port:${9000+mode.charCodeAt(0)},path:'/',secure:false};setInterval(()=>{if(window.G&&G.st().state!=='load')for(let i=0;i<3;i++){window.bot&&window.bot();G.step(1/60);}},50);`);
if(via==='room')await cx.addInitScript(()=>{const id='p'+Math.random().toString(36).slice(2,10);const room=n=>{const ch=new BroadcastChannel(n),P=new Map(),L=[];let me={peer:id,sameTab:true,isMe:true,presence:{}};P.set(id,me);let t=0;const tell=c=>L.forEach(f=>f({peers:[...P.values()],joined:[],left:[],updated:[],...c}));ch.onmessage=e=>{const m=e.data;if(m.bye){const o=P.get(m.id);if(o){P.delete(m.id);tell({left:[o]});}return;}if(m.hi)ch.postMessage({id,p:me.presence});const o=P.get(m.id),q={peer:m.id,sameTab:false,isMe:false,presence:m.p||{}};P.set(m.id,q);tell(o?{updated:[q]}:{joined:[q]});};setTimeout(()=>ch.postMessage({id,hi:1,p:{}}),50);
 const flush=()=>{t=0;ch.postMessage({id,p:me.presence});};return{presence:async p=>{const o={...me.presence,...p};if(JSON.stringify(o).length>4096)throw window.BIG=1,new Error('big');me={...me,presence:JSON.parse(JSON.stringify(o))};P.set(id,me);if(!t)t=setTimeout(flush,33);},peers:()=>[...P.values()],onPeers:f=>{L.push(f);setTimeout(()=>f({peers:[...P.values()],joined:[...P.values()],left:[],updated:[]}),10);},leave:async()=>{ch.postMessage({id,bye:1});L.length=0;setTimeout(()=>ch.close(),50);}};};
 window.claude={use:async n=>n==='room'?{join:async c=>room(c)}:null};});
const pg=[];for(let i=0;i<3;i++){const p=await cx.newPage();p.on('pageerror',e=>{console.log('PAGEERR',i,e.stack.slice(0,500));process.exitCode=1;});pg.push(p);}
await Promise.all(pg.map(async p=>{await p.goto('file://'+require('path').join(__dirname,'../index.html'));await p.waitForFunction('window.ready||window.fail',null,{timeout:40000});}));
const ev=(i,f,a)=>pg[i].evaluate(f,a),st=i=>ev(i,()=>T.st()),W=async(i,f,t=12000)=>pg[i].waitForFunction(f,null,{timeout:t}).then(()=>true).catch(()=>false),click=(i,s)=>ev(i,s=>document.querySelector(s).click(),s),sl=ms=>new Promise(r=>setTimeout(r,ms));
for(let i=0;i<3;i++)await ev(i,i=>{document.getElementById('nm').value=['ئاراس','دلێر','شێرۆ'][i];document.getElementById('mu').click();},i);
if(mode==='ffa'){await ev(2,()=>{document.getElementById('cd').value='zzzz9';document.getElementById('jn').click();});ok(await W(2,"/چ ژوور/.test(document.getElementById('er').textContent)",16000),'wrong code gives a clear message');}
await click(0,'#mk');ok(await W(0,"T.st().state==='lobby'"),'host in lobby',await ev(0,()=>document.getElementById('er').textContent));const code=await ev(0,()=>document.getElementById('ro').textContent);
for(const i of[1,2]){await ev(i,c=>{document.getElementById('cd').value=c;document.getElementById('jn').click();},code);ok(await W(i,"T.st().state==='lobby'"),'player '+i+' joined',await ev(i,()=>document.getElementById('er').textContent));}
ok(await W(0,"document.querySelectorAll('#pl li').length===3"),'host sees 3 names',await ev(0,()=>document.getElementById('pl').innerText.replace(/\n/g,' | ')));
const map=mode==='ffa'?1:mode==='team'?2:0;await click(0,`#md [data-g=${mode}]`);await click(0,`#lobby [data-m="${map}"]`);if(mode!=='coop')await click(0,'[data-n="5"]');await sl(300);
await click(0,'#sg');for(let i=0;i<3;i++)ok(await W(i,'T.st().live',30000),'player '+i+' in the match',JSON.stringify(await st(i)));
await sl(600);const pos=await Promise.all([0,1,2].map(i=>ev(i,()=>[T.net.me,T.pl.x,T.pl.z,[...T.mates].map(([k,m])=>[k,m.x,m.z,m.ok])])));let bad=0;for(const a of pos)for(const[k,x,z,o]of a[3]){const q=pos.find(p=>p[0]===k);if(!q||!o||Math.hypot(q[1]-x,q[2]-z)>.5)bad++;}ok(!bad,'everyone stands in the same place on all screens');
const ids=pos.map(p=>p[0]);
const duel=async(a,v)=>{await ev(a,([v])=>{const m=T.mates.get(v);const s=G.SP();window.bot=()=>{T.pl.x=m.x+1.3;T.pl.z=m.z;T.pl.y=m.y+.4;T.face(m.x,m.y+1.2,m.z);T.input.fire=m.dead?0:1;};},[ids[v]]);};
if(mode!=='coop'){
 const tm=await ev(0,()=>T.lob().tm);const mateT=ids.findIndex((k,i)=>i&&tm[k]===tm[ids[0]]),foeI=mode==='team'?ids.findIndex(k=>tm[k]!==tm[ids[0]]):1;
 if(mode==='team'){ok(mateT>0&&foeI>0,'teams are split',JSON.stringify(Object.values(tm)));await duel(0,mateT);await sl(2500);const s=await st(mateT);ok(s.hp===100&&s.deaths===0,'no friendly fire',s.hp);}
 await duel(0,foeI);ok(await W(0,'T.st().kills>=1',15000),'a kill is counted',JSON.stringify(await st(0)));const s=await st(foeI);ok(s.deaths===1&&s.down>0,'the victim is down',JSON.stringify(s));
 ok(await W(foeI,'T.st().down<=0&&T.st().hp===100',8000),'the victim comes back');
 const t2=3-foeI;ok(await W(t2,`T.mates.get(${JSON.stringify(ids[0])}).kills>=1&&/./.test(document.getElementById('bd').innerText)`),'the third player sees the score',await ev(t2,()=>document.getElementById('bd').innerText.replace(/\n/g,' ')));
 ok(await W(0,"T.st().state==='win'",40000),'first to 5 wins',JSON.stringify(await st(0)));ok(await W(foeI,"T.st().state==='dead'"),'the other side loses',await ev(foeI,()=>document.getElementById('ed').textContent));
 if(mode==='team')ok((await st(mateT)).state==='win','the team mate wins too');
 await ev(0,()=>{window.bot=null;});await click(0,'#re');for(const i of[1,2])ok(await W(i,"T.st().state==='lobby'"),'player '+i+' is back in the lobby');
 await click(0,'#sg');ok(await W(1,'T.st().live',30000)&&(await st(1)).kills===0,'a second match starts at zero');
 await click(1,'#mn');ok(await W(0,'T.mates.size===1'),'someone leaving is noticed');
}else{
 ok(await W(1,'T.robots().length>0',15000),'the guest sees robots');await ev(1,()=>{T.pl.hp=100;window.bot=()=>{T.pl.hp=100;const b=T.robots().filter(b=>!b.dead).sort((a,b)=>Math.hypot(a.x-T.pl.x,a.z-T.pl.z)-Math.hypot(b.x-T.pl.x,b.z-T.pl.z))[0];if(b)T.face(b.x,b.y+1.3,b.z);T.input.fire=b?1:0;};});for(const i of[0,2])await ev(i,()=>{window.bot=()=>{T.pl.hp=100;};});
 ok(await W(1,'T.st().kills>=2',45000),'the guest kills robots',JSON.stringify(await st(1)));const h=await st(0),g=await st(1);ok(h.wave===g.wave,'same wave on both',h.wave+' '+g.wave);
 for(const i of[0,1,2])await ev(i,()=>{window.bot=null;T.input.fire=0;T.hurt(500);});ok(await W(0,"T.st().state==='dead'",9000)&&await W(1,"T.st().state==='dead'")&&await W(2,"T.st().state==='dead'"),'everyone down ends the match',(await st(1)).state);
 await click(0,'#re');await W(1,"T.st().state==='lobby'");await click(0,'#mn3');ok(await W(1,"T.st().state==='multi'&&/نەما/.test(document.getElementById('er').textContent)",20000),'host leaving is explained to guests',(await st(1)).state);
}
ok(!(await ev(0,()=>window.BIG)),'packets fit in 4 KiB');await b.close();process.exit();})().catch(e=>{console.log('ERR',e.message.slice(0,600));process.exit(1);});
