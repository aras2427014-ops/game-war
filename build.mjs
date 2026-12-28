// joins the source files into one page: node build.mjs
import fs from 'fs';const d=new URL('.',import.meta.url).pathname,r=f=>fs.readFileSync(d+f,'utf8');
const wrap=(f,n)=>`// ===== ${f} =====\nconst ${n}=(()=>{\n${r(f).replace(/^import .*$/gm,'').replace(/^export (async )?(const|let|function|class) /gm,'$1$2 ')}\nreturn{${[...r(f).matchAll(/^export (?:async )?(?:const|let|function|class) ([\w$]+)/gm)].map(m=>m[1]).join(',')}};})();\n`;
let w=wrap('world.js','World').replace('(()=>{','(()=>{\nconst{rng}=Mo;').replace('return{MAP','return{N,pathY,MAP');
const js=`import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';\n`+wrap('shaders.js','S')+wrap('models.js','Mo')+w+wrap('audio.js','Au')+wrap('guns.js','Gu')+wrap('net.js','Ne')+`// ===== main.js =====\nconst {MAP,N,pathX,pathY,base,buildLand,sunHeights}=World,{snd,audioOn,setVol,play,windLevel}=Au,{MAPS,setMap,HALF,CZ}=World,{GUNS}=Gu,{net,ev,send,join,leave,newCode,cleanCode,inArtifact}=Ne;\n`+r('main.js').replace(/^import .*$/gm,'');
fs.writeFileSync(d+'index.html',r('page.html').replace('/*GAME*/',()=>js));console.log('index.html',fs.statSync(d+'index.html').size);
