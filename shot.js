// Opens the game in a headless browser, plays a recorded run, freezes it, saves any LEVEL.
// node shot.js <outdir> <scene> <levels> [width height quality]      THREE_JS=path to a local three.module.js (optional)
const{chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{const[out,scene='run',lv='0,1,2,3,4,5',w='960',h='540',q='1']=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:+w,height:+h}});
 const seen=new Set();p.on('console',m=>{const k=m.text().replace(/0x\w+/,'').slice(0,160);if(seen.has(k))return;seen.add(k);if(['error','warning'].includes(m.type())&&!/ReadPixels|fonts\.g|ERR_/.test(m.text()))console.log(m.type(),(m.text().match(/ERROR: .*|^> .*/gm)||[m.text().slice(0,300)]).slice(0,8).join('\n'));});p.on('requestfailed',r=>{if(/three/.test(r.url())){console.log('three.js did not load:',r.url());process.exit(1);}});p.on('pageerror',e=>console.log('PAGEERR',e.stack));
 await p.addInitScript(`window.__cap={w:${w},h:${h},q:${q},tex:${process.env.TEX||256},msaa:${process.env.MSAA||0},map:${process.env.MAP||0},fog:[96,54,48],ft:[8,6]}`);
 await p.route('**/three.module.js',r=>process.env.THREE_JS?r.fulfill({path:process.env.THREE_JS,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}):r.continue());
 await p.route('**/fonts.g*/**',r=>r.abort());
 await p.goto('file://'+path.join(__dirname,'index.html'));const t0=Date.now(),iv=setInterval(()=>p.evaluate('window.stage').then(s=>console.log('stage',JSON.stringify(s))).catch(()=>{}),5000);await p.waitForFunction('window.ready||window.fail',null,{timeout:600000});const f=await p.evaluate('window.fail');if(f){console.log(f);process.exit(1);}clearInterval(iv);console.log('built',Date.now()-t0,'ms');
 const code=fs.readFileSync(path.join(__dirname,'scenes.js'),'utf8');await p.evaluate(code+`;window.SC=scenes`);
 for(const s of scene.split(',')){console.log(s,JSON.stringify(await p.evaluate(s=>{const r=SC[s]();return r||G.st();},s)));
  for(const l of lv.split(',')){const t=Date.now();const u=await p.evaluate(l=>{G.setLevel(+l);G.resetInfo();G.draw(1);const i=G.info(),o={tri:i.triangles,calls:i.calls};return[document.getElementById('c').toDataURL('image/jpeg',.93),o,document.getElementById('c').getContext('webgl2').getError()];},l);fs.writeFileSync(`${out}/${s}-L${l}.jpg`,Buffer.from(u[0].split(',')[1],'base64'));console.log(s,'L'+l,JSON.stringify(u[1]),'gl',u[2],Date.now()-t,'ms');}}
 await b.close();})();
