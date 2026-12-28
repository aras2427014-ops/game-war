// All GLSL for the game. One uniform, uL (LEVEL 0..5), switches every visual upgrade live.
export const COMMON = /* glsl */`
uniform float uL,uT; uniform vec3 uSun,uSunC,uAmbU,uAmbD,uAmbH; uniform vec3 uCam;uniform float uLK,uSnow;uniform vec3 uGC,uRC;
uniform sampler2D uHeight,uNorm,uSunH,uSky,uTrack,uTop;
uniform highp sampler3D uN3;
uniform highp sampler2DShadow uSh,uShW; uniform mat4 uShM,uShWM; uniform float uIsW;
uniform vec4 uPL[4]; uniform vec3 uPC[4];
uniform highp sampler2DArray uTA,uTB;
const float MAP=768.,MR=1024.;
float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec4 tn(vec3 p){return texture(uN3,p/32.);}
float fb(vec3 p){return tn(p).r*.5+tn(p*2.03+7.).g*.27+tn(p*4.1+3.).b*.15+tn(p*8.3).a*.08;}
float pathX(float z){return sin(z*.021)*7.;}
float pathY(float z){return -z*.035+sin(z*.05)*.6;}
float hAt(vec2 w,float ch){vec2 p=(w/MAP+.5)*MR-.5;p=clamp(p,vec2(0),vec2(MR-2.));ivec2 i=ivec2(floor(p));vec2 f=fract(p);
 vec2 a=mix(texelFetch(uHeight,i,0).rg,texelFetch(uHeight,i+ivec2(1,0),0).rg,f.x),b=mix(texelFetch(uHeight,i+ivec2(0,1),0).rg,texelFetch(uHeight,i+ivec2(1,1),0).rg,f.x);
 vec2 r=mix(a,b,f.y);return ch<.5?r.y:r.x;}
float mountSun(vec3 P){vec2 u=P.xz/MAP+.5;if(abs(u.x-.5)>.49||abs(u.y-.5)>.49)return 1.;return smoothstep(-.7,.9,P.y-texture(uSunH,u).r+.35);}
float sunVis(vec3 P,vec3 N){
 float s=mountSun(P);
 vec4 c=uShM*vec4(P+N*.07,1.);vec3 q=c.xyz*.5+.5;
 vec2 e=abs(c.xy);float k=max(e.x,e.y);
 if(k<.98&&q.z<1.){float a=0.;float r=1.2/2048.;
  a+=texture(uSh,vec3(q.xy+vec2(-r,-r*.4),q.z-.0006));a+=texture(uSh,vec3(q.xy+vec2(r*.4,-r),q.z-.0006));
  a+=texture(uSh,vec3(q.xy+vec2(r,r*.4),q.z-.0006));a+=texture(uSh,vec3(q.xy+vec2(-r*.4,r),q.z-.0006));
  s*=mix(a*.25,1.,smoothstep(.88,.98,k));}
 if(uIsW>.5){vec4 w=uShWM*vec4(P+N*.0025,1.);vec3 t=w.xyz*.5+.5;float a=0.;float r=1.4/1024.;
  a+=texture(uShW,vec3(t.xy+vec2(-r,-r*.4),t.z-.0015));a+=texture(uShW,vec3(t.xy+vec2(r*.4,-r),t.z-.0015));
  a+=texture(uShW,vec3(t.xy+vec2(r,r*.4),t.z-.0015));a+=texture(uShW,vec3(t.xy+vec2(-r*.4,r),t.z-.0015));s*=a*.25;}
 return s;}
vec2 skyUV(vec3 d){float e=asin(clamp(d.y,-1.,1.))/1.5708;return vec2(atan(d.x,-d.z)/6.28318+.5,.5+.5*sign(e)*sqrt(abs(e)));}
vec3 skyL(vec3 d,float lod){return textureLod(uSky,skyUV(d),lod).rgb;}
#ifdef FRAG
vec3 bump(vec3 N,vec3 P,float h){vec3 dx=dFdx(P),dy=dFdy(P);vec3 a=cross(dy,N),b=cross(N,dx);float t=dot(dx,a);
 vec3 g=sign(t)*(dFdx(h)*a+dFdy(h)*b);g*=min(1.,.75*abs(t)/(length(g)+1e-20));return normalize(abs(t)*N-g+N*1e-9);}
vec3 amb(vec3 N){vec3 a=mix(uAmbD,uAmbU,N.y*.5+.5);return uL<2.5?a:a+uAmbH*max(0.,dot(N,normalize(vec3(uSun.x,.15,uSun.z))));}
struct Sf{vec3 a;float r;float m;float tr;float ao;vec3 e;};
vec3 lit(Sf s,vec3 P,vec3 N,vec3 V,vec3 Ng){
 vec3 F0=mix(vec3(.04),s.a,s.m),D=s.a*(1.-s.m);float nv=max(dot(N,V),.02);
 vec3 R=reflect(-V,N);float fr=pow(1.-nv,5.);vec3 F=F0+(max(vec3(1.-s.r),F0)-F0)*fr;
 vec3 c=D*amb(N)*s.ao;
 vec3 env=uL<2.5?mix(uAmbD,uAmbU,smoothstep(-.2,.6,R.y)):mix(uAmbD*.8,skyL(vec3(R.x,max(R.y,.02),R.z),2.+s.r*4.),smoothstep(-.35,.12,R.y));
 c+=env*F*(1.-s.r*.55)*s.ao;
 if(uL>2.5){
  float v=sunVis(P,Ng),nl=max(dot(N,uSun),0.);vec3 H=normalize(V+uSun);float nh=max(dot(N,H),0.),a=max(s.r*s.r,.012),a2=a*a;
  float d=nh*nh*(a2-1.)+1.;float G=a2/(3.1416*d*d)*.25/mix(max(nl,nv)*max(nl,.1)+.02,1.,a);
  vec3 Fs=F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.);
  c+=uSunC*v*nl*(D+min(Fs*G,vec3(12.)));
  if(s.tr>0.)c+=uSunC*v*s.a*s.tr*(.25*max(-dot(N,uSun),0.)+pow(max(dot(-V,uSun),0.),5.)*1.1);
 }
 for(int i=0;i<4;i++){if(uPL[i].w<=0.)continue;vec3 l=uPL[i].xyz-P;float q=dot(l,l);l/=sqrt(q);c+=uPC[i]*(D*max(dot(N,l),0.)+F0*pow(max(dot(N,normalize(l+V)),0.),24.))/(1.+q)*uPL[i].w;}
 return c+s.e;}
#endif
`;

// ---------- textures: twelve surfaces from the PDF, made seamless on the GPU ----------
export const TEX_FRAG = /* glsl */`
uniform float uLay;varying vec2 vUv;
float h(vec2 p,float s){vec3 q=fract(vec3(p.xyx)*.1031+s*.137);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 u,vec2 f,float s){vec2 p=u*f,i=floor(p),w=fract(p);w=w*w*(3.-2.*w);
#define C(a,b) h(mod(i+vec2(a,b),f),s)
 return mix(mix(C(0,0),C(1,0),w.x),mix(C(0,1),C(1,1),w.x),w.y);}
float fb(vec2 u,vec2 f,float s){float a=.5,r=0.;for(int i=0;i<6;i++){r+=a*vn(u,f,s+float(i));f*=2.;a*=.5;}return r/.984;}
vec3 wo(vec2 u,vec2 f,float s){vec2 p=u*f,i=floor(p),w=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=vec2(x,y),k=mod(i+c,f);vec2 o=vec2(h(k,s),h(k,s+5.));float d=length(c+o-w);if(d<a){b=a;a=d;id=h(k,s+9.);}else b=min(b,d);}return vec3(a,b-a,id);}
float scr(vec2 u,float f,float s,float wd,float sp,float side){float r=0.;for(int k=0;k<4;k++){float ff=f+float(k)*2.;vec2 p=u*ff+vec2(float(k)*.37,float(k)*.61),i=mod(floor(p),ff),w=fract(p)-.5;float a=mix(h(i,s+float(k))*3.14,(h(i,s+float(k))-.5)*.5,side);
 float l=abs(dot(w,vec2(-sin(a),cos(a)))+(h(i,s+20.)-.5)*.4),g=abs(dot(w,vec2(cos(a),sin(a))));
 float len=.12+.3*h(i,s+31.);r=max(r,smoothstep(wd,0.,l)*smoothstep(len,len-.08,g)*step(sp,h(i,s+40.+float(k)))*(.4+.6*h(i,s+50.)));}return r;}
void main(){vec2 u=vUv;vec3 c=vec3(.5);float H=.5;int L=int(uLay+.5);
 float n=fb(u,vec2(4),1.+uLay),m=fb(u,vec2(16),11.+uLay),g=vn(u,vec2(512),3.);
 if(L==0){float q=m*.6+n*.4;float chip=smoothstep(.585,.597,q),rim=smoothstep(.565,.577,q)-chip;float s=scr(u,9.,2.,.012,.35,0.);float s2=scr(u,3.,7.,.006,.6,0.);
  c=mix(vec3(.30,.255,.145),vec3(.37,.32,.21),n)*(.86+.28*m)*(.94+.12*g);c=mix(c,vec3(.44,.41,.33),s*.45);H=.6+.03*g;c=mix(c,vec3(.035),rim);
  vec3 st=vec3(.46,.45,.43)*(.75+.5*vn(u,vec2(8,400),4.));st=mix(st,vec3(.22,.09,.035),smoothstep(.55,.75,fb(u,vec2(30),8.))*.6);c=mix(c,st,max(chip,s2));H=mix(H,.3,max(chip,s2*.8));H-=rim*.1;}
 else if(L==1){float s=vn(u,vec2(6,380),2.)*.5+vn(u,vec2(12,512),5.)*.5;c=vec3(.045,.047,.052)*(.88+.24*s)+vec3(.03)*smoothstep(.45,.75,n);float k=scr(u,9.,3.,.007,.45,1.);c=mix(c,vec3(.33,.34,.36),k*.55);
  c=mix(c,vec3(.13,.05,.02),smoothstep(.72,.80,m)*.4);H=.5+.03*s-k*.2+.05*g;}
 else if(L==2){vec3 w=wo(u+.004*vec2(m,n),vec2(56),2.);float p=smoothstep(.02,.4,w.y);float cr=1.-smoothstep(0.,.05,abs(fb(u,vec2(5,8),4.)-.5));float rub=smoothstep(.52,.68,n);
  c=mix(vec3(.012),vec3(.034,.031,.029),p)*(.8+.5*w.z);c=mix(c,vec3(.13,.065,.032)*(.7+.5*p),rub*.65);c=mix(c,vec3(.2,.17,.13),(1.-p)*smoothstep(.5,.7,m)*.4);float k=scr(u,7.,3.,.008,.6,0.);c=mix(c,vec3(.24,.2,.16),k*.5);H=.35+.35*p*(1.-.5*rub)-cr*.18;}
 else if(L==3){vec2 q=u*192.;float a=sin(q.x*6.283),b=sin(q.y*6.283);float wv=mix(a,b,step(.5,fract((floor(q.x)+floor(q.y))*.5)))*.5+.5;vec2 r=abs(fract(u*48.)-.5);float rs=smoothstep(.42,.48,max(r.x,r.y))*smoothstep(.35,.6,m);
  c=vec3(.045,.075,.135)*(.72+.45*wv)*(.75+.5*n)+vec3(.03,.035,.045)*rs;c=mix(c,vec3(.13,.11,.09),smoothstep(.55,.75,m)*.45);c=mix(c,vec3(.55,.58,.62),smoothstep(.7,.8,fb(u,vec2(40),5.))*.5);H=.4+.18*wv+.12*rs;}
 else if(L==4){float q=n*.55+m*.45;float ch=smoothstep(.60,.612,q);float run=smoothstep(.55,.8,vn(u,vec2(60,3),4.))*smoothstep(.45,.6,n);vec3 p=vec3(.50,.49,.46)*(.85+.25*m);p=mix(p,vec3(.33,.16,.07),run*.6);
  vec3 r=mix(vec3(.07,.028,.014),vec3(.27,.105,.032),fb(u,vec2(24),6.))*(.7+.6*g);float k=scr(u,8.,3.,.005,.5,0.);p*=1.-.25*k;c=mix(p,r,ch);H=mix(.65,.36+.16*m,ch)-.03*k;float bl=smoothstep(.12,.0,wo(u,vec2(28),6.).x);H+=bl*.06;c*=1.-.3*bl;}
 else if(L==5){float b=fract(u.y*12.);float by=floor(u.y*12.);float ln=smoothstep(.035,0.,min(b,1.-b));float gr=vn(u,vec2(6,220),by);c=vec3(.27,.275,.28)*(.8+.3*n)*(.9+.2*gr)*(.92+.16*h(vec2(by,1.),2.));
  vec3 w=wo(u,vec2(38),3.);float hl=smoothstep(.13,.09,w.x)*step(.72,w.z);float ck=1.-smoothstep(0.,.006,abs(fb(u,vec2(3),7.)-.5));ck*=smoothstep(.45,.6,m);float st=smoothstep(.5,.85,vn(u,vec2(26,2),8.))*n;c*=1.-.55*st;c=mix(c,vec3(.2,.1,.05),smoothstep(.62,.9,vn(u,vec2(20,2),18.))*.35);
  float ex=smoothstep(.66,.7,n);vec3 gv=wo(u,vec2(70),5.);c=mix(c,vec3(.24)*(.5+gv.z)*smoothstep(0.,.2,gv.y),ex);c*=1.-.7*max(hl,ck);c=mix(c,vec3(.62),smoothstep(.6,.8,fb(u,vec2(50),9.))*.35);H=.6+.06*gr-ln*.15-hl*.4-ck*.35-ex*.15*(1.-smoothstep(0.,.3,gv.y));}
 else if(L==6){vec3 w=wo(u+.02*vec2(n,m),vec2(26,18),2.);float p=smoothstep(.0,.3,w.y);c=mix(vec3(.022,.016,.012),vec3(.12,.092,.072)*(.6+.7*w.z),p);c=mix(c,vec3(.17,.075,.04),p*(1.-smoothstep(.1,.45,w.y))*.7);c*=.75+.5*m;c=mix(c,vec3(.25,.29,.2),smoothstep(.64,.7,fb(u,vec2(9),6.))*p*.7);c=mix(c,vec3(.7),smoothstep(.66,.8,fb(u,vec2(48),7.))*.4);H=.15+.6*p*(.6+.4*w.z)+.08*m;}
 else if(L==7){float r=sin((u.y*9.+3.4*fb(u,vec2(3),2.))*6.283)*.5+.5;r=mix(.5,r,smoothstep(.40,.62,fb(u,vec2(3),21.))*.7);float gr=vn(u,vec2(400),3.)*.5+g*.5;c=vec3(.80,.815,.84)*(.95+.05*r)*(.93+.12*gr);float nd=scr(u,16.,5.,.02,.93,0.);c=mix(c,vec3(.16,.11,.06),nd*.85);c=mix(c,vec3(.2),step(.9965,vn(u,vec2(150),6.))*.8);H=.35+.13*r+.1*gr+.22*m;}
 else if(L==8){vec2 q=u+vec2(0,.03*n);float st=fb(q,vec2(3,34),2.);vec3 w=wo(q,vec2(5,9),4.),w2=wo(q,vec2(13,21),6.);float ck=smoothstep(.05,0.,w.y),ck2=smoothstep(.05,0.,w2.y)*.6;c=mix(vec3(.035,.038,.043),vec3(.14,.145,.155),st)*(.65+.6*w.z)*(.8+.4*w2.z);
  float qz=1.-smoothstep(0.,.008,abs(fb(u,vec2(2,4),12.)-.52));c=mix(c,vec3(.45,.44,.42),qz*.6);c=mix(c,vec3(.2,.1,.05),smoothstep(.62,.78,fb(u,vec2(6),13.))*.35);c=mix(c,vec3(.24,.27,.2),smoothstep(.68,.73,fb(u,vec2(14),15.))*.6);c*=1.-.75*max(ck,ck2);c=mix(c,vec3(.6),smoothstep(.62,.8,fb(u,vec2(60),16.))*ck*.8);H=.3+.3*w.z+.16*w2.z+.2*st-.3*ck-.14*ck2;}
 else if(L==9){float s=vn(u,vec2(420,5),2.);c=vec3(.62,.25,.12)*(.75+.4*s);float k=scr(u.yx,5.,3.,.008,.3,1.);c=mix(c,vec3(.95,.55,.4),k*.7);c=mix(c,vec3(.2,.085,.04),smoothstep(.5,.75,n)*.6);H=.5+.1*s-k*.2;}
 else if(L==10){float k=scr(u,8.,3.,.007,.25,0.),d=scr(u,3.,8.,.008,.55,0.);float ch=smoothstep(.62,.635,m*.7+n*.3);c=vec3(.040,.041,.044)*(.7+.5*n)*(.85+.3*g);c=mix(c,vec3(.12),k*.7);float e=smoothstep(.60,.62,m*.7+n*.3)-ch;c=mix(c,vec3(.012,.009,.008),e);c=mix(c,mix(vec3(.42),vec3(.2,.08,.03),smoothstep(.4,.6,vn(u,vec2(60),4.))),max(ch,d));c=mix(c,vec3(.17,.16,.15),smoothstep(.5,.8,n)*.3);H=.6-.12*k-.4*d-.25*ch;}
 else{vec2 q=u*64.;vec2 f=fract(q);float o=mod(floor(q.x)+floor(q.y),2.);float t=o<.5?sin(f.x*3.1416):sin(f.y*3.1416);float e=o<.5?f.y:f.x;t*=smoothstep(0.,.2,e)*smoothstep(1.,.8,e)*.4+.6;c=mix(vec3(.02),vec3(.17,.145,.085)*(.75+.5*h(floor(q),4.)),t);c*=mix(.35,1.15,smoothstep(.35,.65,n));c=mix(c,vec3(.28,.25,.2),smoothstep(.6,.8,m)*.4);H=.2+.6*t;}
 gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),clamp(H,0.,1.));}`;
// second pass: normal, roughness and ambient occlusion worked out from each colour picture
export const TEX_FRAG2 = /* glsl */`
uniform float uLay,uPx;uniform highp sampler2DArray uTA;varying vec2 vUv;
float H(vec2 o){return texture(uTA,vec3(vUv+o*uPx,uLay)).a;}
void main(){float h=H(vec2(0));vec2 n=vec2(H(vec2(-1,0))-H(vec2(1,0)),H(vec2(0,-1))-H(vec2(0,1)))*3.2;n+=vec2(H(vec2(-3,0))-H(vec2(3,0)),H(vec2(0,-3))-H(vec2(0,3)))*1.2;
 float b=0.;for(int i=0;i<12;i++){float a=float(i)*2.4,r=2.+float(i)*1.6;b+=H(vec2(cos(a),sin(a))*r);}b/=12.;
 vec3 c=texture(uTA,vec3(vUv,uLay)).rgb;c*=c;float l=dot(c,vec3(.3,.6,.1));int L=int(uLay+.5);
 float r=.8;if(L==0)r=mix(.78,.34,smoothstep(.3,.45,l)*step(c.r-c.b,.09));else if(L==1)r=mix(.5,.25,smoothstep(.06,.3,l));else if(L==2)r=mix(.72,.42,smoothstep(.0,.08,c.r-c.b));else if(L==3)r=.85;else if(L==4)r=mix(.6,.93,smoothstep(.05,.15,c.r-c.b));else if(L==5)r=.88;else if(L==6)r=.92;else if(L==7)r=.7;else if(L==8)r=mix(.38,.8,smoothstep(.02,.2,l));else if(L==9)r=mix(.42,.22,smoothstep(.2,.5,l));else if(L==10)r=mix(.55,.28,smoothstep(.08,.35,l));
 n=n/sqrt(1.+dot(n,n));gl_FragColor=vec4(n*.5+.5,r,clamp(1.-(b-h)*2.2,.25,1.));}`;

// ---------- terrain ----------
export const TERR_VERT = /* glsl */`
uniform vec2 uC;uniform float uS;varying vec3 vW;varying vec2 vG;
#ifdef FAR
varying vec3 vNf;
void main(){vW=position;vNf=normal;vG=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
#else
void main(){vec2 g=position.xz;vec2 w=uC+g*uS;float e=max(abs(w.x-uCam.x),abs(w.y-uCam.z))/(32.*uS);
 w-=fract(g*.5)*2.*uS*clamp((e-.7)/.2,0.,1.);vG=w;float h=hAt(w,uL);
 if(uL>.5)h+=(vn2(w*1.7)-.5)*.10+(vn2(w*.55+9.)-.5)*.12;vW=vec3(w.x,h,w.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}
#endif`;
export const TERR_FRAG = /* glsl */`
uniform vec2 uHC;uniform float uHS,uS;varying vec3 vW;varying vec2 vG;
#ifdef FAR
varying vec3 vNf;
#endif
vec4 two(vec2 u,float l,float k,out vec4 B){vec2 o=vec2(.37,.61);vec4 a=texture(uTA,vec3(u,l)),b=texture(uTA,vec3(u.yx*vec2(1,-1)*.93+o,l));vec4 a2=texture(uTB,vec3(u,l)),b2=texture(uTB,vec3(u.yx*vec2(1,-1)*.93+o,l));B=mix(a2,b2,k);return mix(a,b,k);}
void main(){vec3 P=vW;
#ifdef FAR
 if(max(abs(P.x),abs(P.z))<379.)discard;vec3 Ng=normalize(vNf);
#else
 if(max(abs(P.x),abs(P.z))>381.)discard;
 if(uHS>0.&&all(lessThan(abs(vG-uHC),vec2(uHS-uS*.06))))discard;
 vec3 Ng=normalize(texture(uNorm,P.xz/MAP+.5).xyz*2.-1.);
#endif
 vec3 V=normalize(cameraPosition-P);float dist=length(cameraPosition-P);
 float dp=abs(P.x-pathX(P.z));float inZ=smoothstep(-170.,-120.,P.z)*smoothstep(40.,12.,P.z);
 float pm=(1.-smoothstep(1.9,3.1,dp+(vn2(P.xz*.35)-.5)*2.2));pm*=inZ;
 if(uL<.5){vec3 n=normalize(cross(dFdx(P),dFdy(P)));if(n.y<0.)n=-n;
  float alt=P.y;vec3 c=mix(mix(vec3(.62,.40,.16),vec3(.13,.47,.07),uSnow),mix(vec3(.72,.52,.26),vec3(.25,.62,.11),uSnow),pm);
  c=mix(c,vec3(.27,.115,.045),smoothstep(24.,26.,alt+vn2(P.xz*.04)*10.));c=mix(c,vec3(.93),uSnow*step(92.,alt+vn2(P.xz*.03)*30.));
  gl_FragColor=vec4(c*(.62+.5*max(dot(n,normalize(vec3(.5,.8,.35))),0.)),1.);return;}
 float fz=smoothstep(140.,420.,dist);float n1=mix(fb(P*.35),fb(P*.018),fz),n2=mix(fb(P*2.1),.5,fz);
 if(uL<1.5){float st=smoothstep(.72,.80,Ng.y);vec3 c=mix(vec3(.17,.175,.18)*(.8+.4*step(.5,n1)),mix(vec3(.30,.21,.12),vec3(.105,.135,.075),uSnow),st);c=mix(c,vec3(.22,.205,.18),pm);
  gl_FragColor=vec4(c*amb(Ng),1.);return;}
 // base rock: strata, facets, cracks. two sizes at once
 vec3 w=vec3(P.x,P.y*2.6,P.z);float a=vn(w*.55),b=vn(w*1.9+5.),cR=fb(w*.12);
 float crack=smoothstep(.06,0.,abs(fb(P*.42+20.)-.47))*.7+smoothstep(.05,0.,abs(fb(P*1.7+3.)-.48))*.5;
 float rh=clamp(a*.45+b*.3+cR*.35-crack*.35,0.,1.);
 vec3 rock=mix(vec3(.050,.053,.060),vec3(.15,.148,.145),a*.5+cR*.5)*(.7+.5*b);
 rock=mix(rock,vec3(.21,.18,.145),clamp(crack+(.35-rh),0.,1.)*.55);
 float rr=.78;vec3 N=Ng;float near=1.-smoothstep(25.,90.,dist);
 vec4 tB=vec4(.5,.5,.7,1.),sB=tB,rB=tB;vec3 snowC=vec3(.80,.82,.85);float sh=0.,ao=1.;
 float tex=step(4.5,uL);
 vec2 fl=P.xz-vec2(0.);
 if(tex>.5){vec3 bw=pow(abs(Ng),vec3(4.));bw/=bw.x+bw.y+bw.z;float k=smoothstep(.4,.6,tn(P*.21).r);vec4 X,Y,Z;vec4 tx=two(P.zy/2.4,8.,k,X),ty=two(P.xz/2.4,8.,k,Y),tz=two(P.xy/2.4,8.,k,Z);
  vec4 t=tx*bw.x+ty*bw.y+tz*bw.z;rB=X*bw.x+Y*bw.y+Z*bw.z;vec3 tc=t.rgb*t.rgb;rock=mix(rock,tc*1.15*(.65+.7*cR),mix(.45,.9,near));rh=mix(rh,rh*.45+t.a*.55,near);
  vec3 dN=vec3(0.,(X.y-.5)*2.,(X.x-.5)*2.)*bw.x+vec3((Y.x-.5)*2.,0.,(Y.y-.5)*2.)*bw.y+vec3((Z.x-.5)*2.,(Z.y-.5)*2.,0.)*bw.z;N=normalize(Ng+dN*.9*(1.-smoothstep(40.,160.,dist)));rr=rB.z;ao=mix(1.,rB.w,near);
  vec4 s=two(P.xz/1.7,7.,k,sB);vec3 sc=s.rgb*s.rgb;snowC=mix(snowC,sc*1.03,.85*near);sh=s.a;}
 rock*=uRC;snowC*=uGC;if(uSnow<.5)snowC*=.86+.22*n1;
 // dirt track under the snow
 vec3 dirt=mix(vec3(.10,.082,.065),vec3(.19,.165,.135),n2);rock=mix(rock,dirt,pm*.9);rh=mix(rh,n2*.8,pm*.7);
 // snow lies where it can: flat ground a lot, thin above 40 degrees, none on walls or under roofs
 float s=smoothstep(.60,.83,Ng.y+(n1-.5)*.34);
 float tk=0.;vec2 tu=(P.xz-vec2(-32.,-120.))/vec2(64.,128.);bool inT=all(greaterThan(tu,vec2(0)))&&all(lessThan(tu,vec2(1)));
 if(inT){vec2 te=vec2(.024)/vec2(64.,128.);for(int i=0;i<4;i++)tk+=texture(uTrack,tu+(vec2(i%2,i/2)*2.-1.+(vec2(vn2(P.xz*23.),vn2(P.xz*23.+7.))-.5)*1.4)*te).r*.25;float cv=0.;for(int i=0;i<4;i++){vec2 o=(vec2(i%2,i/2)*2.-1.)*.09+(vec2(n1,n2)-.5)*.7;float top=30.-texture(uTop,tu+o/vec2(64.,128.)).r*60.;cv+=smoothstep(.5,.9,top-P.y)*step(-29.,top);}s*=1.-.24*cv;}
 s*=1.-pm*(.33+.5*smoothstep(.45,.62,n1));
 s=max(0.,s-tk*.52);
 float q=s*1.7-rh*(1.15-.15*s)-.06;float sm=smoothstep(0.,.14,q);
 float mid=(vn(vec3(P.x*.30,P.y*.95,P.z*.30))*.62+vn(vec3(P.x*.8,P.y*2.1,P.z*.8)+4.)*.26)*(1.-Ng.y)*1.9*(1.-smoothstep(110.,260.,dist));
 float rim=smoothstep(-.22,0.,q)*(1.-sm);
 float sH=(vn2(P.xz*2.2)*.05+vn2(P.xz*7.)*.012)*near;
 float H=mix(rh*.13,.05+sH+sm*.03,sm)-tk*.055;
 vec3 Nb=bump(mix(N,Ng,sm*.85),P,H*(1.-smoothstep(30.,120.,dist))+mid);
 if(tex>.5)Nb=normalize(Nb+vec3((sB.x-.5),0.,(sB.y-.5))*1.1*sm*near);
 Sf f;f.a=mix(rock*(1.-.5*rim),snowC*(1.-.10*tk),sm);f.r=mix(rr,mix(.9,.62,uSnow),sm);f.m=0.;f.tr=sm*.06*uSnow;f.ao=mix(ao,1.,sm)*(1.-.35*tk);f.e=vec3(0);
 vec3 c=lit(f,P,Nb,V,Ng);
 if(uL>2.5&&uSnow>.5&&sm>.5&&dist<30.){ // single sparkles that change as you move
  vec3 g=floor(P*150.);float r=h1(g);if(r>.9965){vec3 rn=normalize(vec3(h1(g+3.)-.5,.55,h1(g+7.)-.5));float sp=pow(max(dot(reflect(-V,rn),uSun),0.),160.);c+=uSunC*sp*3.5*sunVis(P,Ng)*(1.-smoothstep(12.,30.,dist));}}
 gl_FragColor=vec4(c,1.);}`;

// ---------- every model: rifle, gloves, robots, props, trees, rocks ----------
export const OBJ_VERT = /* glsl */`
attribute vec3 aCol;attribute vec2 aM;attribute vec4 iData;attribute vec4 aBI,aBW,aPx;uniform sampler2D uBones;
varying vec3 vP,vNL,vW,vN,vC;varying vec2 vM,vU;varying vec4 vI;varying float vF;
void main(){mat4 m=modelMatrix;
#ifdef USE_INSTANCING
 m=m*instanceMatrix;
#endif
 float sc=length(m[1].xyz);vP=position*sc;vNL=normal;vC=aCol;vM=aM;vU=uv;vI=iData;
#ifdef USE_INSTANCING
 if(aBW.x>0.){int r=int(iData.y+.5);m=mat4(0.);for(int k=0;k<4;k++){int o=int(aBI[k]+.5)*3;vec4 a=texelFetch(uBones,ivec2(o,r),0),b=texelFetch(uBones,ivec2(o+1,r),0),c=texelFetch(uBones,ivec2(o+2,r),0);m+=aBW[k]*mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}vP=position;vM=vec2(aPx.x,aPx.y/600.);}
#endif
vec4 w=m*vec4(position,1.);vN=normalize(mat3(m)*normal);
 vF=0.;
#ifdef TREE
 float d=distance(m[3].xz,uCam.xz)*uLK;vF=smoothstep(70.,84.,d);float y=position.y;
 if(uL>.5)w.xz+=vec2(sin(uT*1.3+m[3].x+y*.5),cos(uT*1.1+m[3].z+y*.4))*.0045*y*(1.+length(position.xz));
#endif
 vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const NEEDLE = /* glsl */`
float needle(vec2 u){float c=abs(u.x);float t=fract(u.y*17.+c*1.6)-.5;float len=.96-.30*fract(sin(floor(u.y*17.+c*1.6)*12.9)*437.);float a=1.-smoothstep(.17,.32,abs(t));return max(a*step(c,len),step(c,.09));}`;
export const OBJ_FRAG = /* glsl */`
varying vec3 vP,vNL,vW,vN,vC;varying vec2 vM,vU;varying vec4 vI;varying float vF;uniform sampler2D uDecal;uniform highp sampler2DArray uPeoC,uPeoN;
${NEEDLE}
float scr(vec2 p,float w,float sp){float r=0.;for(int k=0;k<3;k++){p=mat2(.8,.6,-.6,.8)*p*1.35+7.3;vec2 c=floor(p),f=fract(p)-.5;float h=h2(c),g=h2(c+17.);float a=h*6.28;float l=abs(dot(f,vec2(-sin(a),cos(a)))+(g-.5)*.35),t=abs(dot(f,vec2(cos(a),sin(a))));r=max(r,smoothstep(w,0.,l)*smoothstep(.45,.2,t+.2*g)*step(sp,g)*(.35+.65*h));}return r;}
void main(){float M=floor(vM.x+.5),ed=vM.y;vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=normalize(cameraPosition-vW);float dist=length(cameraPosition-vW);
 if(vF>0.&&h2(gl_FragCoord.xy)<vF)discard;
 if(M==11.&&uL>.5){float a=needle(vU);if(dist<45.&&a<.5)discard;}
 bool man=M>19.5;vec3 body=vec3(0);float skin=0.;
 if(man){vec3 uv=vec3(vU,vI.x);vec3 t=uL<4.5?textureLod(uPeoC,uv,uL<1.5?5.:3.5).rgb:texture(uPeoC,uv).rgb;body=pow(t,vec3(2.2));skin=M<20.5?1.:smoothstep(.14,.26,t.r-t.b);
  float g=dot(body,vec3(.3,.6,.1));vec3 cl=vI.w<.5?mix(body,vec3(g),.6)*vec3(.50,.45,.38):vI.w<1.5?body*vec3(.62,.80,1.12):body*vec3(1.05,.70,.58);body=mix(cl,body,skin);
  if(vM.y>.115&&vM.y<.185){body=(vI.w>.5&&vI.w<1.5?vec3(.02,.13,.50):vec3(.50,.018,.012))*(.6+1.6*sqrt(g));skin=0.;}}
 if(uL<.5){gl_FragColor=vec4((man?body*1.5:vC)*(.66+.46*max(dot(N,normalize(vec3(.5,.8,.35))),0.)),1.);if(M==13.)gl_FragColor.rgb=vC;return;}
 vec3 e=vec3(0);
 if(M==13.){float g=vI.y;vec3 ey=vI.w>.5&&vI.w<1.5?vec3(.5,2.4,6.5):vec3(6.,.35,.16);gl_FragColor=vec4(ey*(.6+g*1.6),1.);if(uL<1.5)gl_FragColor.rgb=ey*.15;return;}
 if(M==17.){gl_FragColor=vec4(uL<2.5?vec3(1.,.08,.03):vec3(14.,1.,.5),1.);return;}
 if(M==14.){vec3 R=reflect(-V,N);float f=.04+.96*pow(1.-abs(dot(N,V)),5.);vec3 k=uL<2.5?uAmbU:skyL(vec3(R.x,max(R.y,.02),R.z),1.);gl_FragColor=vec4(k*f+vec3(.02,.035,.05)*uAmbU*.4,.10+f*.5);return;}
 vec3 col=man?body:vC;
 if(M==15.){vec4 d=texture(uDecal,vU);if(uL<1.5||d.a<.4||fb(vP*60.)>.68)discard;col=vC;}
 if(uL<1.5){if(M==11.)col=vec3(.035,.10,.045)*(.7+.6*vU.y);gl_FragColor=vec4(col*amb(N)*(M==2.||M==1.||M==10.?1.15:1.),1.);return;}
 Sf s;s.a=col;s.r=.8;s.m=0.;s.tr=0.;s.ao=1.;s.e=e;float H=0.,ts=1.,lay=-1.,bs=1.;
 if(M==1.){ts=.3;lay=0.;}else if(M==2.){ts=.22;lay=1.;}else if(M==3.){ts=.16;lay=2.;}else if(M==4.){ts=.12;lay=3.;}else if(M==5.){ts=1.6;lay=4.;}else if(M==6.){ts=2.4;lay=5.;}else if(M==7.){ts=.9;lay=6.;}else if(M==8.){ts=2.4;lay=8.;}else if(M==9.){ts=.1;lay=9.;}else if(M==10.){ts=.55;lay=10.;}else if(M==12.){ts=.055;lay=11.;}
 vec3 q=vP/ts+vI.x*17.;vec3 an=abs(vNL);vec2 bu=an.x>an.y&&an.x>an.z?q.zy:an.y>an.z?q.xz:q.xy;
 float n1=fb(q*3.),n2=fb(q*13.);vec3 Ng=N;
 if(M==1.||M==5.||M==10.){
  float ex=M==5.?0.:.10;float k=ed*.34*(.4+n1)+n2*.62+n1*.2-ex;float chip=smoothstep(.555,.575,k),pr=smoothstep(.525,.545,k);
  float a=scr(bu*4.,.02,.35),b=scr(bu*1.7+5.,.010,.62);
  vec3 steel=vec3(.50,.49,.47)*(.7+.5*n2);vec3 prim=M==1.?vec3(.05,.045,.042):vec3(.10,.05,.035);
  s.a=col*(.78+.42*n1);s.r=M==10.?.5:.62;s.a=mix(s.a,prim,max(pr*.9,a*.6));
  if(M==5.){vec3 ru=mix(vec3(.075,.03,.015),vec3(.25,.10,.035),n2);s.a=mix(s.a,ru,max(chip,b*.6));s.a=mix(s.a,ru,smoothstep(.55,.8,fb(vec3(q.x*6.,q.y*.5,q.z*6.)))*.5);s.r=mix(s.r,.92,chip);}
  else{float t=max(chip,b);s.a=mix(s.a,steel,t);s.m=t*.95;s.r=mix(s.r,.33,t);}
  s.a=mix(s.a,vec3(.12,.10,.08),smoothstep(.45,.75,n1)*.32);H=-max(max(pr*.5,chip),max(a*.4,b))*ts*.004;
 }else if(M==2.){float a=scr(bu*4.,.018,.3);s.a=col*(.75+.5*n1);s.m=.85;s.r=.42+.16*n2;float t=max(a*.6,ed*smoothstep(.42,.6,n2)*.75);s.a=mix(s.a,vec3(.42),t);s.r=mix(s.r,.28,t);H=-a*.0006;
 }else if(M==3.||M==4.||M==12.){s.r=.82;s.a=col*(.7+.6*n1);if(M==3.){s.a=mix(s.a,vec3(.12,.065,.035),ed*smoothstep(.4,.6,n1)*.6);s.r=.6;}H=(M==4.?(sin(bu.x*400.)*sin(bu.y*400.))*.00006:fb(q*22.)*.0012);s.tr=M==4.?.05:0.;
 }else if(M==6.){s.a=vec3(.29,.29,.285)*(.65+.6*n1)*(col/.3);float st=smoothstep(.5,.85,fb(vec3(q.x*5.,q.y*.4,q.z*5.)));s.a*=1.-.5*st;float l=smoothstep(.04,0.,abs(fract(q.y*6.)-.5)-.0);s.a*=1.-.12*l;s.r=.9;H=n2*.012-l*.004;
 }else if(M==7.){float c=fb(vec3(q.x*9.,q.y*2.,q.z*9.));s.a=col*(.45+1.1*c);s.r=.92;H=c*.03;
 }else if(M==8.){vec3 w=vW*vec3(1.,2.4,1.);float a=vn(w*1.1),b=vn(w*4.);s.a=mix(vec3(.05,.053,.06),vec3(.155),a*.6+n1*.4)*(.7+.5*b)*uRC;H=(a*.5+b*.2)*.10;s.r=.75;
 }else if(M==9.){s.m=1.;s.a=col*(.7+.5*n1);s.r=.3;
 }else if(M==11.){s.a=mix(vec3(.012,.028,.016),vec3(.035,.062,.030),vU.y)*(.7+.6*vI.z);s.r=.75;s.tr=.55;s.ao=.5+.5*ed;
 }else if(M==18.){float g=fb(vec3(vP.x*90.,vP.y*70.,vP.z*7.)+fb(vP*14.)*2.);s.a=col*(.45+1.0*g);s.a=mix(s.a,col*1.7,ed*smoothstep(.5,.7,n2)*.35);s.r=.38+.25*g;H=g*.0003;
 }else if(man){s.a=col;s.r=skin>.5?.52:M==21.?.88:.74;s.tr=skin*.12;s.e+=vec3(.16,.05,.02)*vI.z;
  if(uL>4.5){vec2 k=texture(uPeoN,vec3(vU,vI.x)).xy*2.-1.;k.y=-k.y;vec3 dx=dFdx(vW),dy=dFdy(vW);vec2 ux=dFdx(vU),uy=dFdy(vU);float dt=ux.x*uy.y-ux.y*uy.x;if(abs(dt)>1e-14){vec3 T=(dx*uy.y-dy*ux.y)/dt,Bn=(dy*ux.x-dx*uy.x)/dt;float q=max(dot(T,T),dot(Bn,Bn));q=1./sqrt(q);N=normalize(N+(T*q*k.x+Bn*q*k.y)*1.1);}}
 }else if(M==16.){s.a=col*(.6+.7*vU.y);s.r=.9;s.tr=.6;}
 // pictures, projected from three sides at real size
 if(uL>4.5&&lay>=0.){vec3 w=pow(an,vec3(5.));w/=w.x+w.y+w.z;vec3 p=vP/ts+vI.x*3.7;
  vec4 A=texture(uTA,vec3(p.zy,lay))*w.x+texture(uTA,vec3(p.xz,lay))*w.y+texture(uTA,vec3(p.xy,lay))*w.z;vec4 X=texture(uTB,vec3(p.zy,lay)),Y=texture(uTB,vec3(p.xz,lay)),Z=texture(uTB,vec3(p.xy,lay));vec4 B=X*w.x+Y*w.y+Z*w.z;
  vec3 c=A.rgb*A.rgb;float lm=dot(c,vec3(.3,.6,.1));vec3 old=s.a;float om=s.m;
  if(M==1.){float mt=smoothstep(.30,.42,lm)*smoothstep(.1,.05,c.r-c.b);vec3 tc=c*col/vec3(.32,.275,.165);float ch=smoothstep(.50,.60,ed*.42*(.35+n1)+(1.-A.a)*.35+n2*.28);s.a=mix(mix(tc,c,mt),mix(vec3(.05),vec3(.48,.46,.43)*(.6+.6*B.w),smoothstep(.55,.7,ch)),ch);s.m=max(mt,smoothstep(.6,.9,ch))*.95;s.r=mix(B.z,.32,ch);}
  else if(M==2.){s.a=mix(c*(col/.05),old,.35);s.r=B.z;s.m=.8;}
  else if(M==5.){float ru=smoothstep(.05,.13,c.r-c.b);s.a=mix(col*lm*2.05,c,ru);s.r=B.z;s.m=0.;}
  else if(M==10.){s.a=mix(c*(col/.045),old,ed*.5);s.m=max(smoothstep(.2,.4,lm),om*ed);s.r=B.z;}
  else if(M==6.){s.a=c*(col/.3);s.r=B.z;}
  else if(M==7.){s.a=c*(col/.1);s.r=B.z;}
  else if(M==8.){s.a=mix(c*1.2*uRC,old,.3);s.r=B.z;}
  else if(M==3.){s.a=mix(c,vec3(.13,.07,.04),ed*.3)*(col/.03);s.r=B.z;}
  else if(M==4.){s.a=c*(col/vec3(.05,.08,.14));s.r=B.z;}
  else{s.a=c;s.r=B.z;}
  s.ao*=mix(1.,B.w,.8);vec3 d=vec3(0,X.y-.5,X.x-.5)*w.x+vec3(Y.x-.5,0,Y.y-.5)*w.y+vec3(Z.x-.5,Z.y-.5,0)*w.z;
  // local tangent offset to world through the interpolated frame
  vec3 L0=normalize(vNL);d-=L0*dot(d,L0);vec3 dW=N*0.;{vec3 up=abs(L0.y)<.9?vec3(0,1,0):vec3(1,0,0);vec3 lt=normalize(cross(up,L0)),lb=cross(L0,lt);vec3 dpx=dFdx(vP),dpy=dFdy(vP),dwx=dFdx(vW),dwy=dFdy(vW);float a=dot(dpx,lt),b=dot(dpx,lb),c2=dot(dpy,lt),e2=dot(dpy,lb),dt=a*e2-b*c2;if(abs(dt)>1e-14){vec3 T=(dwx*e2-dwy*b)/dt,Bn=(dwy*a-dwx*c2)/dt;dW=T*dot(d,lt)+Bn*dot(d,lb);}}
  N=normalize(N+dW*(1.9)*(1.-smoothstep(20.,60.,dist)));H*=.35;
  if(uIsW>.5&&uSnow>.5&&(M==1.||M==2.||M==3.)){ // frost on the metal, melted drops, snow in the seams of the glove
   float fr=smoothstep(.54,.68,fb(vP*46.)+.18*max(Ng.y,0.)+.08*ed-.05)*(M==3.?.26:.30);s.a=mix(s.a,vec3(.72,.76,.82),fr);s.m*=1.-fr;s.r=mix(s.r,.7,fr);
   if(M!=3.){vec2 g=bu*ts/.012;vec2 c=floor(g),f=fract(g)-.5+(vec2(h2(c+3.),h2(c+9.))-.5)*.5;float rr=.09+.16*h2(c+5.);float dr=step(.86,h2(c))*smoothstep(rr,rr-.05,length(f));s.r=mix(s.r,.06,dr);H+=dr*.0009;s.a*=1.-.3*dr;}}
 }
 N=bump(N,vW,H);
 if(M==15.){s.a=col;s.r=.7;s.m=0.;}
 // snow on props, trees and rocks
 if(uIsW<.5&&uSnow>.5&&!man&&M!=10.&&M!=9.&&M!=1.&&M!=2.&&M!=15.){float cov=1.;vec2 tu=(vW.xz-vec2(-32.,-120.))/vec2(64.,128.);
  if(M!=11.&&M!=7.&&all(greaterThan(tu,vec2(0)))&&all(lessThan(tu,vec2(1)))){float top=30.-texture(uTop,tu).r*60.;cov=1.-smoothstep(.35,.7,top-vW.y);}
  float nz=fb(vW*1.6);float up=M==11.?Ng.y*.5+.42:Ng.y;float k=smoothstep(.52,.80,up+(nz-.5)*.6)*cov;float qh=k*1.5-n2*.9-.12;float sm=smoothstep(0.,.16,qh);if(M==11.)sm=smoothstep(.50,.70,nz*.65+.34*vU.y*max(N.y,0.)+.12)*.92;if(M==16.)sm*=.25;
  s.a=mix(s.a*(1.-.4*smoothstep(-.2,0.,qh)*(1.-sm)*step(M,10.)),vec3(.80,.82,.86),sm);s.r=mix(s.r,.65,sm);s.m*=1.-sm;s.tr*=1.-.6*sm;N=normalize(mix(N,Ng,sm*.7));}
 if(M==10.){s.e+=vec3(1.4,.5,.15)*vI.w*0.+vec3(3.,1.2,.4)*max(vI.z,0.);}
 gl_FragColor=vec4(lit(s,vW,N,V,Ng),1.);}`;
export const DEPTH_FRAG = /* glsl */`varying vec2 vM,vU;${NEEDLE}
void main(){if(vM.x>13.5&&vM.x<14.5||vM.x>14.5&&vM.x<15.5)discard;if(abs(vM.x-11.)<.4&&needle(vU)<.5)discard;gl_FragColor=vec4(1);}`;
// tree pictures for the distance
export const IMP_FRAG = /* glsl */`varying vec3 vP,vNL,vC;varying vec2 vM,vU;${NEEDLE}
void main(){float n=step(10.5,vM.x);if(n>.5&&needle(vU)<.5)discard;vec3 N=normalize(vNL);if(!gl_FrontFacing)N=-N;gl_FragColor=vec4(n,clamp(N.y*.5+.5,0.,1.),vU.y*.6+.4*vM.y,1.);}`;
export const CARD_VERT = /* glsl */`uniform float uMode;uniform vec2 uSz;varying vec2 vU;varying vec3 vW,vN;varying float vF,vR;
void main(){vec3 c=instanceMatrix[3].xyz;float s=length(instanceMatrix[1].xyz);float d=distance(c.xz,uCam.xz)*uLK;vec3 r;
 if(uMode<.5){r=normalize(instanceMatrix[0].xyz)*position.z+normalize(instanceMatrix[2].xyz)*(1.-abs(position.z));r=normalize(r);vF=min(smoothstep(66.,80.,d),1.-smoothstep(190.,215.,d));}
 else{vec2 t=normalize(uCam.xz-c.xz);r=vec3(t.y,0,-t.x);vF=smoothstep(185.,210.,d);}
 vec3 p=c+r*position.x*uSz.x*s+vec3(0,position.y*uSz.y*s-.1,0);vU=vec2(position.x*.5+.5,position.y);vW=p;vec3 f=normalize(vec3(uCam.x-c.x,0,uCam.z-c.z));vN=normalize(f*.55+r*position.x*.9+vec3(0,.35,0));vR=fract(c.x*.37+c.z*.73);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
export const CARD_FRAG = /* glsl */`uniform sampler2D uImp;varying vec2 vU;varying vec3 vW,vN;varying float vF,vR;
void main(){if(vF<1.&&h2(gl_FragCoord.xy+.5)>vF)discard;vec4 t=texture(uImp,vU);if(t.a<.33)discard;t.rgb/=t.a;vec3 N=normalize(vN);
 if(uL<1.5){gl_FragColor=vec4(mix(vec3(.12,.08,.06),vec3(.035,.10,.045)*(.5+.7*t.b),t.r)*amb(N),1.);return;}
 Sf s;s.a=mix(vec3(.05,.035,.027),mix(vec3(.012,.028,.016),vec3(.035,.062,.03),t.b)*(.8+.4*vR),t.r);float sm=smoothstep(.50,.72,fb(vW*1.6)*.65+.34*t.b*t.g+.12)*.92;s.a=mix(s.a,vec3(.8,.82,.86),sm);s.r=.8;s.m=0.;s.tr=.45*t.r;s.ao=.45+.55*t.b;s.e=vec3(0);
 gl_FragColor=vec4(lit(s,vW,N,normalize(cameraPosition-vW),N),1.);}`;

// ---------- sky ----------
export const FS_VERT = `varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}`;
export const SKYLUT_FRAG = /* glsl */`varying vec2 vUv;uniform vec3 uSun;
const float Rg=6360e3,Rt=6420e3;const vec3 bR=vec3(5.8e-6,13.5e-6,33.1e-6);const float bM=9e-6;
vec2 od(vec3 p,vec3 d){float b=dot(p,d),c=dot(p,p)-Rt*Rt,t=-b+sqrt(max(b*b-c,0.));vec2 o=vec2(0);for(int i=0;i<8;i++){float h=length(p+d*t*(float(i)+.5)/8.)-Rg;o+=vec2(exp(-h/8000.),exp(-h/1200.))*t/8.;}return o;}
void main(){float az=(vUv.x-.5)*6.28318,v=vUv.y*2.-1.;float el=sign(v)*v*v*1.5708;el=max(el,.001);vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
 vec3 o=vec3(0,Rg+1800.,0);float b=dot(o,d),t=-b+sqrt(b*b-dot(o,o)+Rt*Rt);vec2 a=vec2(0);vec3 R=vec3(0),M=vec3(0);
 for(int i=0;i<16;i++){float f0=float(i)/16.,f1=float(i+1)/16.;f0*=f0;f1*=f1;float ds=t*(f1-f0);vec3 p=o+d*t*(f0+f1)*.5;float h=length(p)-Rg;vec2 e=vec2(exp(-h/8000.),exp(-h/1200.))*ds;a+=e;vec2 s=a+od(p,uSun);vec3 T=exp(-bR*s.x-bM*1.1*s.y);R+=T*e.x;M+=T*e.y;}
 float mu=dot(d,uSun),g=.78;float pr=.0597*(1.+mu*mu),pm=.1194*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
 vec3 c=(R*bR*pr+M*bM*pm)*26.;c+=vec3(.05,.085,.16)*(.35+.65*smoothstep(0.,.8,d.y));gl_FragColor=vec4(c,1.);}`;
export const SKY_FRAG = /* glsl */`varying vec2 vUv;uniform mat4 uIVP;
void main(){vec4 f=uIVP*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(f.xyz/f.w-uCam);vec3 c;
 if(uL<.5)c=vec3(.115,.44,.76);else if(uL<2.5){c=mix(vec3(.36,.40,.44),vec3(.24,.28,.33),smoothstep(0.,.7,d.y));if(uL>1.5)c*=.92+.16*fb(vec3(d.xz/(d.y+.25)*3.,2.));}
 else{c=skyL(d,0.);float mu=max(dot(d,uSun),0.);
  if(d.y>.0){vec2 p=d.xz/(d.y+.12);p=mat2(.86,.5,-.5,.86)*p;float w=fb(vec3(p*1.2,4.+uT*.004));float k=fb(vec3(p.x*1.4+w*2.5,p.y*7.+w*3.,uT*.006))*.65+fb(vec3(p.x*4.+w*3.,p.y*22.,9.))*.35;k=smoothstep(.44,.74,k)*smoothstep(.02,.22,d.y)*(1.-.35*d.y);
   vec3 cl=uSunC*(.07+.45*pow(mu,10.))+skyL(vec3(d.x,.25,d.z),3.)*.55;c=mix(c,cl,k*.72);}
  c+=uSunC*(smoothstep(.99985,.99995,mu)*60.+pow(mu,900.)*2.2+pow(mu,60.)*.12);}
 gl_FragColor=vec4(c,1.);}`;

// ---------- fog volume, laid out as an atlas of slices ----------
export const FOG_LIB = /* glsl */`uniform vec3 uFR;uniform vec2 uFT;uniform mat4 uIVP;uniform vec3 uFwd;
float sD(float t){return 3.*pow(140./3.,t);}
float dS(float d){return log(d/3.)/log(140./3.);}
vec3 rayOf(vec2 u){vec4 f=uIVP*vec4(u*2.-1.,1.,1.);vec3 r=f.xyz/f.w-uCam;return r/dot(r,uFwd);}`;
export const FOG_FRAG = /* glsl */`varying vec2 vUv;uniform float uFront,uFogD;uniform vec4 uPush[10];
void main(){vec2 a=vUv*uFT;vec2 c=floor(a);float k=c.x+c.y*uFT.x;vec2 u=fract(a);float d=sD((k+.5)/uFR.z);vec3 r=rayOf(u);vec3 P=uCam+r*d;float D=d*length(r);
 float h=max(P.y-pathY(clamp(P.z,-140.,30.)),0.);float base=exp(-max(h-3.,0.)*.55)+.035*exp(-h*.03);
 vec3 w1=vec3(uT*.5,-uT*.05,uT*.75),w2=vec3(uT*1.3,-uT*.2,uT*1.7);
 float n1=tn((P*vec3(1,1.5,1)+w1)/11.).r*.62+tn((P*vec3(1,1.3,1)+w1)/5.3+9.).g*.38,n2=tn((P+w2)/2.6).b*.6+tn((P+w2)/1.2).a*.4;
 float sh=smoothstep(.43,.62,n1*.74+n2*.26);sh*=.35+.65*sh;float low=smoothstep(3.2,.0,h)*.07;
 float fr=smoothstep(uFront-6.,uFront+8.,D+(n1-.5)*26.);
 float s=uFogD*base*(sh+low)*fr;for(int i=0;i<10;i++){if(uPush[i].w<=0.)continue;s*=smoothstep(uPush[i].w*.35,uPush[i].w,distance(P,uPush[i].xyz));}
 float mu=dot(normalize(r),uSun),g=.62;float ph=min(.10*((1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)),.62)+.13;
 float v=sunVis(P,vec3(0));vec3 L=uSunC*ph*v*(.55+.45*exp(-max(3.2-h,0.)*sh*.8))+uAmbU*.62+uAmbH*.3;
 for(int i=0;i<4;i++){if(uPL[i].w<=0.)continue;vec3 l=uPL[i].xyz-P;L+=uPC[i]*uPL[i].w*.55/(1.+dot(l,l)*.6);}
 gl_FragColor=vec4(L*s,s);}`;
export const FOGI_FRAG = /* glsl */`varying vec2 vUv;uniform sampler2D uFog;
void main(){vec2 a=vUv*uFT;vec2 c=floor(a);int k=int(c.x+c.y*uFT.x);ivec2 q=ivec2(fract(a)*uFR.xy);float T=1.;vec3 S=vec3(0);float rl=length(rayOf(fract(a)));float d0=3.;int nx=int(uFT.x);
 for(int i=0;i<=k;i++){float d1=sD(float(i+1)/uFR.z);vec4 f=texelFetch(uFog,q+ivec2(i%nx,i/nx)*ivec2(uFR.xy),0);float ds=(d1-d0)*rl;d0=d1;float e=exp(-f.a*ds);if(f.a>1e-6)S+=T*f.rgb*(1.-e)/f.a;T*=e;if(T<.003)break;}
 gl_FragColor=vec4(S,T);}`;
export const FOG_READ = /* glsl */`uniform sampler2D uFogI;
vec4 fogS(vec2 u,float k){k=clamp(k,0.,uFR.z-1.);vec2 c=vec2(mod(k,uFT.x),floor(k/uFT.x+.0001));vec2 e=.5/uFR.xy;return textureLod(uFogI,(c+clamp(u,e,1.-e))/uFT,0.);}
vec4 fogAt(vec2 u,float z){if(uL<3.5||z<3.)return vec4(0,0,0,1);float t=dS(min(z,140.))*uFR.z-1.;float k=floor(t);vec4 a=k<0.?vec4(0,0,0,1):fogS(u,k);return mix(a,fogS(u,k+1.),fract(t));}`;
export const AO_FRAG = /* glsl */`varying vec2 vUv;uniform sampler2D uDepth;uniform vec2 uNF,uAs;
float lz(vec2 u){float d=textureLod(uDepth,u,0.).r*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-d*(uNF.y-uNF.x));}
vec3 vp(vec2 u){float z=lz(u);return vec3((u*2.-1.)*uAs*z,-z);}
void main(){vec3 p=vp(vUv);if(-p.z>120.){gl_FragColor=vec4(1);return;}vec3 n=normalize(cross(dFdx(p),dFdy(p)));float o=0.;float a0=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))*6.28;float R=clamp(-p.z*.05,.35,1.6);
 for(int i=0;i<14;i++){float f=(float(i)+.5)/14.;float a=a0+float(i)*2.4;vec2 u=vUv+vec2(cos(a),sin(a))*f*R/(-p.z)/uAs*.5;vec3 q=vp(u)-p;float l=length(q);o+=max(dot(q,n)-.03-.002*-p.z,0.)/(l+.02)*smoothstep(R*1.4,R*.3,l);}
 gl_FragColor=vec4(clamp(1.-o/14.*2.6,0.,1.));}`;
export const COMP_FRAG = /* glsl */`varying vec2 vUv;uniform sampler2D uCol,uDepth,uAO;uniform vec2 uNF,uAOp;
void main(){vec3 c=texture(uCol,vUv).rgb;float d=texture(uDepth,vUv).r;vec4 f=uIVP*vec4(vUv*2.-1.,d*2.-1.,1.);vec3 P=f.xyz/f.w;vec3 r=P-uCam;float D=length(r),z=dot(r,uFwd);r/=D;bool sky=d>=.99999;
 if(uL>1.5&&!sky){float a=0.;for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++)a+=texture(uAO,vUv+(vec2(x,y)-.5)*uAOp).r;a/=16.;c*=mix(a,1.,smoothstep(60.,120.,D));}
 if(uL>.5&&!sky){if(uL<2.5)c=mix(c,vec3(.34,.38,.42),1.-exp(-D*.0009));else{ // far things turn paler and take the colour of the sky
   vec3 h=skyL(normalize(vec3(r.x,max(r.y,.03)+.03,r.z)),2.5);vec3 e=exp(-max(D-20.,0.)*vec3(.00062,.00078,.00104));c=c*e+h*(1.-e)*.9;}}
 vec4 fg=fogAt(vUv,sky?140.:z);c=c*fg.a+fg.rgb;gl_FragColor=vec4(c,1.);}`;

// ---------- particles ----------
export const PART_VERT = /* glsl */`attribute vec4 iP;attribute vec4 iV;attribute vec4 iC;attribute vec2 iK;varying vec2 vU;varying vec4 vC;varying float vK,vZ,vR;varying vec4 vFg;varying vec4 vS;varying vec3 vW;
void main(){vec3 c=iP.xyz;float s=iP.w;vec4 v=viewMatrix*vec4(c,1.);vec2 q=position.xy;vU=q;vK=iK.x;vR=iK.y;
 if(iK.x>.5&&iK.x<1.5){vec3 e=(viewMatrix*vec4(iV.xyz,0.)).xyz;vec2 d=length(e.xy)>1e-4?normalize(e.xy):vec2(1,0);v.xyz+=e*iV.w*q.x;v.xy+=vec2(-d.y,d.x)*q.y*s;}
 else{float a=iK.y;v.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*q*s;}
 vZ=-v.z;vC=iC;vW=c;gl_Position=projectionMatrix*v;vS=gl_Position;vec4 k=projectionMatrix*viewMatrix*vec4(c,1.);vFg=k.w>0.?fogAt(k.xy/k.w*.5+.5,k.w):vec4(0,0,0,1);}`;
export const PART_FRAG = /* glsl */`varying vec2 vU;varying vec4 vC;varying float vK,vZ,vR;varying vec4 vFg;varying vec4 vS;varying vec3 vW;uniform sampler2D uDepth;uniform vec2 uNF;
void main(){float d=texture(uDepth,vS.xy/vS.w*.5+.5).r*2.-1.;float z=2.*uNF.x*uNF.y/(uNF.y+uNF.x-d*(uNF.y-uNF.x));if(z<vZ)discard;float r=length(vU);vec4 o;
 if(vK<.5||vK>2.5&&vK<3.5){float n=uL<1.5?1.:fb(vec3(vU*2.6+vR*9.,vR*5.+uT*.25));float a=uL<1.5?step(r,.7):smoothstep(1.,.15,r+(n-.5)*1.1);a*=vC.a*clamp((z-vZ)*1.6,0.,1.);
  vec3 L=uL<2.5?amb(vec3(0,1,0)):uSunC*mountSun(vW)*(.22+.28*max(dot(normalize(vec3(vU,.5)),(viewMatrix*vec4(uSun,0)).xyz),0.))+uAmbU*.7;for(int i=0;i<4;i++)if(uPL[i].w>0.){vec3 l=uPL[i].xyz-vW;L+=uPC[i]*uPL[i].w*.3/(1.+dot(l,l));}o=vec4(vC.rgb*L*a,a);o.rgb=o.rgb*vFg.a+vFg.rgb*a;}
 else if(vK<1.5){float a=smoothstep(1.,0.,abs(vU.y))*smoothstep(1.,.4,abs(vU.x));o=vec4(vC.rgb*a*vC.a*mix(vFg.a,1.,.25),0.);}
 else if(vK<2.5){float an=atan(vU.y,vU.x);float n=uL<1.5?.5:fb(vec3(vU*2.2+vR*7.,vR*11.));float sp=.62+.38*sin(an*5.+vR*20.)*sin(an*3.+vR*9.);float a=pow(max(0.,1.-r/max(sp*(.55+n*.9),.05)),1.4);if(uL<1.5)a=step(max(abs(vU.x),abs(vU.y)),.6);o=vec4(vC.rgb*a*vC.a,0.);}
 else{float a=exp(-r*r*8.)*.8+exp(-r*r*40.)-.0003;float k=pow(vFg.a,.30);o=vec4(vC.rgb*max(a,0.)*vC.a*k,0.);} // eye glow: comes through the fog
 if(uL<2.5)o.rgb/=max(1.,max(o.r,o.g)*.9);gl_FragColor=o;}`;
export const SNOW_VERT = /* glsl */`attribute vec3 iO;varying vec2 vU;varying float vA,vZ;varying vec4 vS;
void main(){vec3 b=vec3(22.,12.,22.);vec3 p=iO*b+vec3(uT*1.1+sin(uT*.7+iO.y*30.)*.5,-uT*(.55+iO.x*.5),uT*.9+cos(uT*.6+iO.x*30.)*.5);p=mod(p-uCam,b)-b*.5;vA=smoothstep(11.,7.,length(p.xz))*smoothstep(.5,1.6,length(p));vec4 v=viewMatrix*vec4(p+uCam,1.);v.xy+=position.xy*(.006+.010*iO.z);vU=position.xy;vZ=-v.z;gl_Position=projectionMatrix*v;vS=gl_Position;}`;
export const SNOW_FRAG = /* glsl */`varying vec2 vU;varying float vA,vZ;varying vec4 vS;uniform sampler2D uDepth;uniform vec2 uNF;
void main(){float d=texture(uDepth,vS.xy/vS.w*.5+.5).r*2.-1.;float z=2.*uNF.x*uNF.y/(uNF.y+uNF.x-d*(uNF.y-uNF.x));if(z<vZ)discard;float a=smoothstep(1.,.2,length(vU))*vA*.75;vec3 c=uL<2.5?uAmbU:uAmbU*1.2+uSunC*.30;gl_FragColor=vec4(c*a,a);}`;
export const DOWN_FRAG = /* glsl */`varying vec2 vUv;uniform sampler2D uSrc;uniform vec2 uPx;uniform float uFirst;
void main(){vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 o=vec2(i%2,i/2)*2.-1.;vec3 s=texture(uSrc,vUv+o*uPx).rgb;if(uFirst>.5){s=min(s,vec3(40.));float l=max(s.r,max(s.g,s.b));s*=max(l-2.6,0.)/(l+.01);}c+=s;}gl_FragColor=vec4(c*.25,1.);}`;
export const UP_FRAG = /* glsl */`varying vec2 vUv;uniform sampler2D uSrc,uAdd;uniform vec2 uPx;
void main(){vec3 c=texture(uSrc,vUv).rgb*4.;for(int i=0;i<4;i++){vec2 o=vec2(i%2,i/2)*2.-1.;c+=texture(uSrc,vUv+o*uPx).rgb*2.+texture(uSrc,vUv+vec2(o.x*(i<2?1.:0.),o.y*(i<2?0.:1.))*uPx*2.).rgb;}gl_FragColor=vec4(c/16.*.95+texture(uAdd,vUv).rgb,1.);}`;
export const FINAL_FRAG = /* glsl */`varying vec2 vUv;uniform sampler2D uSrc,uBloom;uniform float uExp,uHurt;
vec3 film(vec3 x){x*=.78;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture(uSrc,vUv).rgb;if(uL>2.5){c+=texture(uBloom,vUv).rgb*.10;vec2 q=vUv-.5;c*=1.-dot(q,q)*.55;c=film(c*uExp);}
 float g=dot(c,vec3(.3,.6,.1));c=mix(c,vec3(g*1.1,g*.5,g*.45),uHurt*.7);c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c+(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.,1.);}`;
export const STAMP_VERT = `varying vec2 vU;varying float vK;attribute float iT;void main(){vU=uv*2.-1.;vK=iT;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`;
export const STAMP_FRAG = `varying vec2 vU;varying float vK;void main(){float a;if(vK<.5){float s=length((vU-vec2(0,.35))/vec2(.85,.62)),h=length((vU-vec2(0,-.62))/vec2(.68,.34));a=smoothstep(1.,.7,min(s,h));}else if(vK<1.5)a=smoothstep(1.,.7,max(abs(vU.x),abs(vU.y)))*.46;else a=smoothstep(1.,.2,length(vU))*.9;gl_FragColor=vec4(a);}`;
