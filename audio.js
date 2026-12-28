// Every sound is made in the browser with the Web Audio API: +-5 % pitch, panned to where it happens, far shots darker and later.
let C=null,out,rev,N,wind;const R=Math.random;
export const snd={vol:.8,slow:1};
export function audioOn(){if(C){C.resume();return;}try{C=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
 const cp=C.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=5;out=C.createGain();out.gain.value=snd.vol;out.connect(cp).connect(C.destination);
 N=C.createBuffer(1,C.sampleRate*2,C.sampleRate);const d=N.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1;
 const len=C.sampleRate*3.2|0,ir=C.createBuffer(2,len,C.sampleRate);for(let c=0;c<2;c++){const q=ir.getChannelData(c);let lp=0;for(let i=0;i<len;i++){const t=i/C.sampleRate;lp+=(R()*2-1-lp)*Math.max(.04,.35-t*.13);q[i]=lp*Math.exp(-t*2.1)*.35;}for(const[t,g]of[[.19,.9],[.41,.6],[.68,.42],[1.05,.28],[1.6,.15]]){const s=(t+c*.023)*C.sampleRate|0;for(let i=0;i<1400;i++)q[s+i]+=(R()*2-1)*g*Math.exp(-i/420)*.5;}}
 rev=C.createConvolver();rev.buffer=ir;const rg=C.createGain();rg.gain.value=.55;rev.connect(rg).connect(out);
 const w=C.createBufferSource();w.buffer=N;w.loop=true;const f=C.createBiquadFilter();f.type='bandpass';f.frequency.value=340;f.Q.value=.6;wind=C.createGain();wind.gain.value=.05;const l=C.createOscillator(),lg=C.createGain();l.frequency.value=.13;lg.gain.value=150;l.connect(lg).connect(f.frequency);l.start();w.connect(f).connect(wind).connect(out);w.start();}
export const setVol=v=>{snd.vol=v;if(out)out.gain.value=v;};
function bus(pan,dist,wet){const g=C.createGain(),p=C.createStereoPanner(),f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=Math.max(500,18000/(1+dist*.09));p.pan.value=Math.max(-1,Math.min(1,pan));g.gain.value=1/(1+dist*.055);g.connect(f).connect(p).connect(out);if(wet){const w=C.createGain();w.gain.value=wet;p.connect(w).connect(rev);}return g;}
function noise(b,t,dur,type,fr,q,g,fe){const s=C.createBufferSource();s.buffer=N;s.playbackRate.value=(.95+R()*.1)*snd.slow;const f=C.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(fr,t);if(fe)f.frequency.exponentialRampToValueAtTime(fe,t+dur);const a=C.createGain();a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0006,t+dur);s.connect(f).connect(a).connect(b);s.start(t,R()*1.5,dur+.05);}
function tone(b,t,dur,f0,f1,g,type='sine'){const o=C.createOscillator(),a=C.createGain(),k=(.95+R()*.1)*snd.slow;o.type=type;o.frequency.setValueAtTime(f0*k,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1*k),t+dur);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0006,t+dur);o.connect(a).connect(b);o.start(t);o.stop(t+dur+.02);}
export function play(n,pan=0,dist=0,k=[1,1,1]){if(!C||C.state!=='running')return;const t=C.currentTime+dist/343,b=bus(pan,dist,{shot:.5,eshot:.6,boom:.8,hit:.15}[n]||0);
 if(n==='shot'){const[f,g,l]=k;noise(b,t,.05*l,'highpass',2200*f,.4,.9*g);noise(b,t,.13*l,'lowpass',2600*f,.7,1.1*g,300*f);tone(b,t,.12*l,170*f,48*f,1.1*g);noise(b,t+.028,.03,'bandpass',4200,3,.25);if(l>1.5)noise(b,t+.03,.5*l,'lowpass',700*f,.5,.35*g,90);}
 else if(n==='eshot'){noise(b,t,.10,'bandpass',900,.8,1.2,250);tone(b,t,.14,120,45,.9);}
 else if(n==='hit'){for(const f of[523,1187,1930,3110])tone(b,t,.10+R()*.22,f,f*.985,.10,'triangle');noise(b,t,.03,'highpass',3000,.5,.5);}
 else if(n==='boom'){noise(b,t,1.1,'lowpass',900,.5,1.7,60);tone(b,t,.7,95,26,1.5);noise(b,t,.06,'highpass',1500,.4,.9);for(let i=0;i<9;i++){const q=t+.25+R()*1.0;tone(b,q,.09+R()*.15,700+R()*2400,600+R()*900,.07,'triangle');}}
 else if(n==='step'){for(let i=0;i<5;i++)noise(b,t+i*.014+R()*.01,.05,'bandpass',1300+R()*2200,1.2,.10);noise(b,t,.08,'lowpass',240,.7,.35);}
 else if(n==='rstep'){noise(b,t,.10,'lowpass',420,.8,.5);tone(b,t,.08,230,150,.12,'triangle');}
 else if(n==='fly'){const o=.5/snd.slow;const s=C.createBufferSource();s.buffer=N;const f=C.createBiquadFilter();f.type='bandpass';f.Q.value=5;f.frequency.setValueAtTime(420,t);f.frequency.exponentialRampToValueAtTime(3400,t+o*.5);f.frequency.exponentialRampToValueAtTime(260,t+o);const a=C.createGain();a.gain.setValueAtTime(.05,t);a.gain.exponentialRampToValueAtTime(2.6,t+o*.5);a.gain.exponentialRampToValueAtTime(.01,t+o);s.connect(f).connect(a).connect(b);s.start(t,0,o+.05);noise(b,t+o*.5,.05,'highpass',2500,.5,.6);}
 else if(n==='out'){noise(b,t,.035,'bandpass',1800,3,.6);tone(b,t,.05,420,180,.2,'triangle');}
 else if(n==='in'){noise(b,t,.05,'bandpass',900,2,.9);tone(b,t,.06,240,90,.4);noise(b,t+.05,.03,'bandpass',3200,4,.4);}
 else if(n==='bolt'){noise(b,t,.03,'bandpass',2600,3,.6);noise(b,t+.09,.04,'bandpass',1700,3,.8);}
 else if(n==='empty')noise(b,t,.02,'bandpass',3600,5,.5);
 else if(n==='hurt'){tone(b,t,.18,130,60,.9);noise(b,t,.09,'lowpass',700,.8,.7);}
 else if(n==='kill')tone(b,t,.09,900,1350,.10,'triangle');
 else if(n==='wave'){tone(b,t,1.6,62,55,.7,'sawtooth');tone(b,t+.05,1.6,93,82,.4,'sawtooth');}
 else if(n==='land')noise(b,t,.14,'lowpass',500,.7,.7);}
export const windLevel=v=>{if(wind)wind.gain.value=v;};
