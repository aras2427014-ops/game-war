const go=n=>{for(let i=0;i<n;i++)G.step(1/60*G.st().ts);};
const face=(x,y,z)=>{const p=G.pl,dx=x-p.x,dz=z-p.z;p.yaw=Math.atan2(-dx,-dz);p.pitch=Math.atan2(y-p.y-1.66,Math.hypot(dx,dz));};
const near=()=>G.robots().filter(b=>!b.dead).sort((a,b)=>Math.hypot(a.x-G.pl.x,a.z-G.pl.z)-Math.hypot(b.x-G.pl.x,b.z-G.pl.z))[0];
const start=()=>{G.reset();G.gun_(true);G.show('play');};
const scenes={
 menu(){},
 play(){ // a simple player that wins the whole game
  start();let log=[],lw=0;for(let i=0;i<60*400&&G.st().state==='play';i++){const b=near();G.pl.hp=100;if(b){const d=Math.hypot(b.x-G.pl.x,b.z-G.pl.z);face(b.x,b.y+1.3,b.z);G.input.fire=d<34?1:0;}else G.input.fire=0;go(1);const s=G.st();if(s.wave!==lw){lw=s.wave;log.push([lw,Math.round(s.simT)]);}}const s=G.st();return{...s,log,wp:[G.wp.mag,G.wp.res,G.wp.rel,G.wp.cd],pl:[G.pl.x,G.pl.z],rb:G.robots().map(b=>[b.x,b.z,b.see,b.hp,b.dead,b.mv,b.slide]),bad:G.robots().filter(b=>!isFinite(b.x+b.y+b.z)).length};},
 die(){start();for(let i=0;i<60*120&&G.st().state==='play';i++)go(1);return G.st();},
 walk(){start();let mx=0;const tr=[];for(const yaw of[0,1.57,-1.57,3.14,.4]){G.pl.yaw=yaw;G.input.f=1;G.input.run=1;for(let i=0;i<900;i++){G.pl.hp=100;go(1);const g=G.Land.at(G.pl.x,G.pl.z);mx=Math.max(mx,g-G.pl.y);}tr.push([G.pl.x.toFixed(1),G.pl.z.toFixed(1),(G.pl.y-G.Land.at(G.pl.x,G.pl.z)).toFixed(2)]);}G.input.f=0;return{under:mx,tr};},
 ...Object.fromEntries([...Array(8)].map((_,i)=>['az'+i,()=>{start();go(20);G.setSun(-70+i*20,15);G.fog(0,175);}])),
 idle(){start();go(60);},
 // a sprint, shots and one kill
 run(){start();G.input.f=1;G.input.run=1;go(110);G.input.f=G.input.run=0;let k=0;for(let i=0;i<900&&!G.st().kills;i++){const b=near();G.pl.hp=100;if(b){face(b.x,b.y+1.3,b.z);G.input.fire=Math.hypot(b.x-G.pl.x,b.z-G.pl.z)<24?1:0;}go(1);}go(3);},
 shoot(){start();go(30);G.fog(0,175);G.addRobot(G.pl.x-1.5,G.pl.z-9);G.addRobot(G.pl.x+3,G.pl.z-15);go(5);const b=near();face(b.x+.8,b.y+1.3,b.z);G.input.fire=1;G.wp.cd=0;go(1);G.input.fire=0;},
 fog(){start();go(20);G.addRobot(G.pl.x+.5,G.pl.z-8);G.addRobot(G.pl.x-4,G.pl.z-16);G.addRobot(G.pl.x+4,G.pl.z-24);go(4);G.pl.yaw=0;G.pl.pitch=0;G.fog(1,-12);},
 ads(){start();go(20);G.fog(0,175);G.addRobot(G.pl.x+1,G.pl.z-14);G.input.ads=1;go(40);const b=near();face(b.x,b.y+1.3,b.z);go(1);G.input.ads=0;},
 gun(){start();go(20);G.fog(0,175);G.pl.pitch=.05;G.pl.yaw=.5;go(1);G.wp.rel=0;},
 reload(){start();go(20);G.wp.mag=3;G.reload();go(48);},
 up(){start();G.pl.z=-45;G.pl.x=-4;go(2);G.fog(0,175);G.pl.yaw=0;G.pl.pitch=.12;},
 sun(){start();G.pl.z=-20;go(2);G.fog(0,175);G.pl.yaw=.8;G.pl.pitch=.16;},
 // arenas: a look from a spawn point, from above, and each gun from the hip and through its sight
 spawn(){start();go(20);G.fog(.2,-12);},
 top(){start();go(2);G.fog(0,175);G.gun_(false);G.pl.x=G.pl.px=0;G.pl.z=G.pl.pz=-22;G.pl.y=G.pl.py=30;G.pl.yaw=0;G.pl.pitch=-.85;},
 mid(){start();go(2);G.fog(0,175);G.pl.x=G.pl.px=9;G.pl.z=G.pl.pz=-43;G.pl.yaw=.6;G.pl.pitch=.02;},
 ...Object.fromEntries([1,2,3,4,5].flatMap(i=>[['g'+i,()=>{start();go(5);G.fog(0,175);G.pick(i);go(60);}],['a'+i,()=>{start();go(5);G.fog(0,175);G.pick(i);go(40);G.input.ads=1;go(70);}],['f'+i,()=>{start();go(5);G.fog(0,175);G.pick(i);go(60);G.input.fire=1;go(1);G.input.fire=0;}]])),
 // the four soldiers side by side: aiming, waiting, walking, and falling
 men(){start();go(3);G.fog(0,175);G.gun_(false);for(let i=0;i<4;i++)G.addRobot(G.pl.x-1.8+i*1.2,G.pl.z-2.5,{still:1,sd:(i+.5)/4,aim:[1,0,1,.0][i],mv:[0,0,0,1][i],ph:1,w:[1,1,2,1][i],yaw:Math.PI+[0,.3,-.7,1.2][i]});go(3);G.pl.yaw=0;G.pl.pitch=-.22;},
 side(){start();go(3);G.fog(0,175);G.gun_(false);for(let i=0;i<4;i++)G.addRobot(G.pl.x-1.8+i*1.2,G.pl.z-2.5,{still:1,sd:(i+.5)/4,aim:1,mv:0,w:[0,3,4,5][i],yaw:Math.PI/2+i*.4});go(3);G.pl.yaw=0;G.pl.pitch=-.22;},
 fall(){start();go(3);G.fog(0,175);G.gun_(false);for(let i=0;i<4;i++)G.addRobot(G.pl.x-2.4+i*1.6,G.pl.z-3.2,{still:1,sd:(i+.5)/4,aim:1,w:1,yaw:Math.PI+.2});go(2);G.robots().slice(-4).forEach((b,i)=>{G.kill(b,{x:0,z:i%2?1:-1},0);go([14,14,22,60][i]);});G.pl.yaw=0;G.pl.pitch=-.35;},
 // close to the hands, from both sides and from the front
 ...Object.fromEntries([0,1,2,3,4,5].flatMap(w=>[0,1,2].map(k=>['h'+w+k,()=>{start();go(3);G.fog(0,175);G.addRobot(G.pl.x,G.pl.z-1.25,{still:1,sd:.1,aim:1,w,yaw:[Math.PI/2,-Math.PI/2,Math.PI*.9][k]});go(2);G.gun_(false);G.pl.yaw=[-.25,.25,0][k];G.pl.pitch=-.18;}]))),
 far(){start();go(3);G.fog(0,175);for(let i=0;i<4;i++)G.addRobot(G.pl.x-4+i*2.6,G.pl.z-6-i*2,{still:1,sd:(i+.5)/4,aim:i&1,w:1,mv:i>1?1:0,ph:i});go(2);G.gun_(false);G.pl.yaw=0;G.pl.pitch=-.12;},
 // faces and team colours
 face(){start();go(3);G.fog(0,175);for(let i=0;i<4;i++){G.addRobot(G.pl.x-.95+i*.62,G.pl.z-1.05,{still:1,sd:(i+.5)/4,aim:0,w:1,el:0,yaw:Math.PI});}go(2);G.gun_(false);G.pl.yaw=0;G.pl.pitch=-.02;},
 team(){start();go(3);G.fog(0,175);G.addRobot(G.pl.x-2,G.pl.z-3,{still:1,sd:.1,aim:0,w:1,yaw:2.6});G.addRobot(G.pl.x,G.pl.z-3,{still:1,sd:.4,av:1,pid:'a',tm:0,aim:.4,w:0,el:0,mv:1,ph:.6,yaw:2.2});G.mode('team');G.addRobot(G.pl.x+1.8,G.pl.z-3,{still:1,sd:.6,av:1,pid:'d',tm:1,aim:1,w:2,el:0,mv:1,ph:2.2,yaw:3.6});go(1);G.gun_(false);G.pl.yaw=0;G.pl.pitch=-.18;},
 bot(){start();go(3);G.fog(0,175);G.addRobot(G.pl.x+.3,G.pl.z-2.6);go(3);G.pl.yaw=0;G.pl.pitch=-.10;}
};
