// Draws every moment that the rules-only tests skip: kills, debris, dead friends, each gun, each map and level.
// THREE_JS=path/to/three.module.js node test/draw.js [map]
const{chromium}=require('playwright');const map=+process.argv[2]||0;(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();let fail=0;p.on('pageerror',e=>{fail=1;console.log('PAGEERR',e.stack.slice(0,300));});
await p.addInitScript(`window.__cap={w:96,h:54,q:0,tex:32,msaa:0,map:${map},fog:[32,18,16],ft:[4,4]}`);await p.route('**/three.module.js',r=>r.fulfill({path:process.env.THREE_JS,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));await p.route('**/fonts.g*/**',r=>r.abort());
await p.goto('file://'+require('path').join(__dirname,'../index.html'));await p.waitForFunction('window.ready||window.fail',null,{timeout:50000});
const r=await p.evaluate(()=>{const bad={};let draws=0,maxDead=0;const D=w=>{draws++;try{G.draw(1);}catch(e){bad[w]=e.message;}};
 for(const L of[0,1,5]){G.setLevel(L);G.reset();G.show('play');for(let g=0;g<6;g++){G.pl.hp=100;G.pick(g);for(let i=0;i<30;i++)G.step(1/60);G.addRobot(G.pl.x-Math.sin(G.pl.yaw)*1.6,G.pl.z-Math.cos(G.pl.yaw)*1.6,{hp:1,still:1});const q=G.robots().at(-1);G.step(1/60);
   for(let i=0;i<90&&!q.dead;i++){G.pl.yaw=Math.atan2(-(q.x-G.pl.x),-(q.z-G.pl.z));G.pl.pitch=Math.atan2(q.y+1.2-G.pl.y-1.66,Math.hypot(q.x-G.pl.x,q.z-G.pl.z));G.input.fire=i%2;G.step(1/60);if(i%8===0)D('L'+L+' gun'+g+' firing');}
   G.input.fire=0;if(!q.dead)bad['L'+L+' gun'+g]='no kill';for(let i=0;i<4;i++){for(let k=0;k<12;k++)G.step(1/60);maxDead=Math.max(maxDead,G.robots().filter(b=>b.dead).length);D('L'+L+' gun'+g+' debris');}}
  G.reload();G.input.ads=1;for(let i=0;i<20;i++)G.step(1/60);D('L'+L+' reload');G.input.ads=0;for(const b of G.robots())if(b.dead)b.dead=12;D('L'+L+' sinking');}
 return{draws,maxDead,bad,gl:document.getElementById('c').getContext('webgl2').getError()};});
console.log('map',map,JSON.stringify(r));if(Object.keys(r.bad).length||r.gl||!r.maxDead)fail=1;await b.close();process.exit(fail);})().catch(e=>{console.log('ERR',e.message.slice(0,300));process.exit(1);});
