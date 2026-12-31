/* Bó hoa hồng ASCII 3D: đám mây điểm -> lưới ký tự (z-buffer) -> WebGL2. */
(()=>{'use strict';
const TAU=Math.PI*2,sin=Math.sin,cos=Math.cos,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const outBack=x=>{x=clamp(x);const c=1.25,y=x-1;return 1+(c+1)*y*y*y+c*y*y},outCubic=x=>{x=1-clamp(x);return 1-x*x*x};
const RNG=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// --- mốc thời gian (giây)
const T={skirt:.15,wrap:.55,bow:1.75,green:2.25,sprig:2.35,sheets:2.45,florets:3.1,buds:3.9,grown:7,open:6.3,stagger:.29,openDur:2.1,tag:12.7,fall:14.6};
const WAIST=-.44,BOTTOM=-1.20,DOME=[0,-.065,0],R=.79,NROSE=19,ROSE=.216,TILT=.57,FLAT=.62,FLASH=.3;
const P={SKIRT:1,WRAP:2,WRAPRED:3,BOW:4,GREEN:5,LEAF:6,GOLD:7,DARK:8,RED:9,FLORET:10,ROSE:11,TAG:40};
const C={cream:[206,218,234],paper:[142,160,186],red:[58,112,232],wine:[38,74,176],green:[24,72,74],mint:[108,176,172],gold:[176,192,216],dark:[62,70,86],white:[196,214,240]};
const GL=" .`'-_:~=+*/\\|()<>{}[]icvxoetnasuprz0Q8S$&#B@%Ilyw3♥";
const G=Object.fromEntries([...GL].map((c,i)=>[c,i])),glyphs=s=>[...s].map(c=>G[c]);
const RAMP={
  rose:glyphs(".:-=+cxoetnasuprz0QS8$&B#"),
  paper:glyphs(".-_/|\\()=+/|\\0oQ80S$Q8&S$"),
  dark:glyphs("..'`::--"),
  green:glyphs("..::-=+coenv0Q"),
  bright:glyphs(":=+oc0QS8$&#")};
const rampOf=p=>p>=P.ROSE&&p<P.TAG?RAMP.rose:p===P.DARK?RAMP.dark:p===P.GREEN?RAMP.green:p===P.LEAF||p===P.BOW||p===P.FLORET?RAMP.bright:RAMP.paper;

// --- gom điểm tĩnh: vị trí, pháp tuyến, màu, phần, lúc xuất hiện, tâm + hướng bay vào
const F=14;                                    // x y z nx ny nz r g b part t cx cy cz
function build(){const out=[],r=RNG(41);
  const surf=(nu,nv,f,o)=>{const e=1e-3;for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
    const u=(i+(o.jit??.5)*r())/nu,v=(j+(o.jit??.5)*r())/nv,p=f(u,v);if(!p)continue;const a=f(u+e,v,1),b=f(u,v+e,1);
    let nx=(a[1]-p[1])*(b[2]-p[2])-(a[2]-p[2])*(b[1]-p[1]),ny=(a[2]-p[2])*(b[0]-p[0])-(a[0]-p[0])*(b[2]-p[2]),nz=(a[0]-p[0])*(b[1]-p[1])-(a[1]-p[1])*(b[0]-p[0]);if(o.n){[nx,ny,nz]=o.n}const l=Math.hypot(nx,ny,nz)||1;
    const c=typeof o.c==='function'?o.c(u,v,p):o.c,k=o.k?o.k(u,v):o.part,t=typeof o.t==='function'?o.t(u,v):o.t,m=o.m||p;
    out.push(p[0],p[1],p[2],nx/l,ny/l,nz/l,c[0],c[1],c[2],k,t,m[0],m[1],m[2])}};
  // tay cầm: giấy kem xếp nếp
  surf(150,34,(u,v)=>{const a=u*TAU,rr=.085+.235*v**1.05*(1+.07*sin(7*a+1));return[rr*sin(a),WAIST-v*(WAIST-BOTTOM)*(1-.05*(1+sin(5*a))),rr*cos(a)]},{c:(u,v)=>C.cream.map(x=>x*(.86+.14*v)),part:P.SKIRT,t:(u,v)=>T.skirt+.45*(1-v)});
  // giấy gói: phễu xoè, viền lượn, hai bên lộ lớp đỏ
  const cone=(a,v)=>{const f=1+.055*v*sin(11*a+.6)+.05*v*sin(5*a),back=(1-cos(a))/2,rr=(.085+(.80+.10*back+.06*sin(a)**2)*v**.74)*f;return[rr*sin(a),WAIST+(.36+.36*back+.09*sin(5*a+1)+.03*sin(17*a))*v**1.15,rr*cos(a)]};
  surf(420,70,(u,v)=>cone(u*TAU,v),{c:(u,v)=>{const a=u*TAU,s=Math.abs(sin(a))>.80;return s&&sin(a*9+v*3)>-.35?C.wine.map((x,i)=>x*.8+[14,14,8][i]):C.paper.map(x=>x*(.55+.45*v))},k:u=>Math.abs(sin(u*TAU))>.80&&sin(u*TAU*9)>-.35?P.WRAPRED:P.WRAP,t:(u,v)=>T.wrap+.72*v+.05*sin(u*TAU*8)});
  // nơ: vòng eo, hai quai, hai đuôi
  surf(140,8,(u,v)=>{const a=u*TAU,q=v*2-1;return[.105*sin(a),WAIST+.045*q,.105*cos(a)]},{c:C.red,part:P.BOW,t:u=>T.bow+.25*Math.abs(u*2-1)});
  for(const s of[-1,1]){
    surf(80,9,(u,v)=>{const a=u*TAU,w=v-.5;return[s*(.115+.115*cos(a)),WAIST+.02+.052*sin(a)+.02*cos(a),.12+w*.085+.03*cos(a)]},{c:C.red,part:P.BOW,t:T.bow+.2,m:[0,WAIST,.12]});
    surf(16,60,(u,v,probe)=>{const w=(u-.5)*.105*(1+.35*v)*.72;if(!probe&&v>.88+.22*Math.abs(u-.5))return null;return[s*(.025+.29*v**.9)+w+.012*sin(v*9),WAIST-.92*v,.13+.17*v**.7+.02*sin(v*11+s)]},{c:(u,v)=>C.red.map(x=>x*(.8+.2*sin(v*11+s))),part:P.BOW,t:(u,v)=>T.bow+.25+.5*v})}
  // nền lá xanh thẫm
  surf(170,48,(u,v)=>{const a=u*TAU,th=1.42*v,q=R*.93+.014*sin(7*a+14*th);return[DOME[0]+q*sin(th)*sin(a),DOME[1]+q*FLAT*cos(th),q*sin(th)*cos(a)]},{c:(u,v)=>C.green.map(x=>x*(.62+.38*sin(u*90)*sin(v*40))),part:P.GREEN,t:(u,v)=>T.green+.55*v});
  // giấy đen phía sau + giấy đỏ hai bên: bay từ ngoài vào
  const sheet=(a,w,h,lean,rad,y0,col,part,t)=>{const o=[sin(a),0,cos(a)],x=[cos(a),0,-sin(a)],m=[o[0]*rad+o[0]*lean*.5,y0+h*.5,o[2]*rad+o[2]*lean*.5];
    surf(46,56,(u,v)=>{const q=(u-.5)*w,top=1-.30*Math.abs(u-.5)*2+.05*sin(u*8),V=v*top,b=.10*(1-(2*u-1)**2),out=rad+lean*V+b;return[o[0]*out+x[0]*q,y0+h*V,o[2]*out+x[2]*q]},{c:(u,v)=>col.map(c=>c*(.72+.28*v)),part,t,m})};
  const back=Math.PI;[[-.25,0],[.32,.18],[-.78,.1],[.85,.3]].forEach(([d,q],i)=>sheet(back+d,.98,.56-.03*i,.36,.58,-.10,C.dark,P.DARK,T.sheets+q));
  [[1.42,.05],[-1.45,.2],[1.95,.35],[-2.0,.45]].forEach(([a,q],i)=>sheet(a,.70,i<2?.46:.52,.38,.66,-.10,C.red.map(x=>x*(i<2?.64:.5)),P.RED,T.sheets+q));
  // khuynh diệp bạc hà quanh viền
  for(let i=0;i<11;i++){const a=i/11*TAU+.25+.25*r(),n=4,tt=T.sprig+.9*r(),th=1.30+.22*r();
    const m=[.8*sin(a),0,.8*cos(a)];
    for(let k=0;k<n;k++){const q=.76+.055*k,aa=a+(k%2?.085:-.085),y=DOME[1]+.20-.075*k-.05*r(),ct=[q*sin(aa),y-(th-1.3)*.2,q*cos(aa)],rr=.112-.010*k,tx=r()*.7,sh=.7+.3*r();
      surf(11,8,(u,v)=>{const g=u*TAU,d=rr*Math.sqrt(v),A=d*cos(g),B=d*sin(g);return[ct[0]+A*cos(aa)+B*.35*sin(aa),ct[1]+B*.9,ct[2]-A*sin(aa)+B*(.35+tx*.3)*cos(aa)]},{c:C.mint.map(x=>x*sh),part:P.LEAF,t:tt,m,n:[sin(aa),.55+.5*r(),cos(aa)]})}}
  // nhánh vàng mảnh
  for(let i=0;i<22;i++){const a=i/22*TAU+.15,b=(r()-.5)*.4,L=.24+.14*r(),tt=T.sprig+.5+.9*r(),m=[.8*sin(a),0,.8*cos(a)];
    surf(34,1,u=>{const q=.78+L*u;return[q*sin(a+b*u*.5),DOME[1]+.08+.16*u+(i%3)*.05,q*cos(a+b*u*.5)]},{c:C.gold,part:P.GOLD,t:tt,m,jit:0})}
  // hoa baby trắng chen giữa
  for(let i=0,seen=[];i<4000&&seen.length<54;i++){const th=Math.acos(mix(cos(1.40),1,r())),a=r()*TAU,d=[sin(th)*sin(a),cos(th),sin(th)*cos(a)];
    if(LEAN.some(q=>q[0]*d[0]+q[1]*d[1]+q[2]*d[2]>cos(.24))||seen.some(q=>q[0]*d[0]+q[1]*d[1]+q[2]*d[2]>cos(.13)))continue;seen.push(d);
    for(let k=0;k<6;k++){const e=[d[0]+(r()-.5)*.17,d[1]+(r()-.5)*.17,d[2]+(r()-.5)*.17],q=R*.99+.04*r(),ct=[e[0]*q,DOME[1]+e[1]*q*FLAT+.03,e[2]*q];
      surf(5,3,(u,v)=>{const g=u*TAU,h=Math.acos(1-1.6*v);return[ct[0]+.017*sin(h)*sin(g),ct[1]+.017*cos(h),ct[2]+.017*sin(h)*cos(g)]},{c:C.white,part:P.FLORET,t:T.florets+.9*th/1.4*-1+1+.15*r(),m:ct})}}
  for(let i=0;i<1100;i++){const th=Math.acos(mix(cos(1.36),1,r())),a=r()*TAU,q=R*(.97+.05*r()),ct=[q*sin(th)*sin(a),DOME[1]+q*FLAT*cos(th),q*sin(th)*cos(a)],b=.5+.5*r();
    surf(3,2,(u,v)=>[ct[0]+.02*(u-.5),ct[1]+.02*(v-.5),ct[2]],{c:C.paper.map(x=>x*b),part:P.FLORET,t:T.florets-.3+1.1*r(),m:ct,n:[sin(a)*.5,.7,cos(a)*.5]})}
  return new Float32Array(out)}

// --- bố trí 19 bông: 1 trên đỉnh, 6 quanh, 12 vòng ngoài
const LEAN=[],TONE=[];
(()=>{const d=(th,a)=>[sin(th)*sin(a),cos(th),sin(th)*cos(a)];LEAN.push(d(0,0));for(let k=0;k<6;k++)LEAN.push(d(.54,TAU*(k+.5)/6+.40));for(let k=0;k<12;k++)LEAN.push(d(1.14,TAU*(k+.5)/12+.40));
  TONE.push(1, 0,2,4,3,0,2, 1,3,0,1,4,2,1,0,2,3,1,4)})();
const ROSES=(()=>{const r=RNG(5),o=LEAN.map((d,i)=>{const p=[d[0]*R*.93,DOME[1]+d[1]*R*.93*FLAT,d[2]*R*.93];
    let x=Math.abs(d[1])>.99?[1,0,0]:[d[2],0,-d[0]],l=Math.hypot(...x);x=x.map(v=>v/l);const z=[x[1]*d[2]-x[2]*d[1],x[2]*d[0]-x[0]*d[2],x[0]*d[1]-x[1]*d[0]],s=r()*TAU,c=cos(s),n=sin(s);
    return{p,d,X:x.map((v,k)=>v*c+z[k]*n),Z:z.map((v,k)=>v*c-x[k]*n),tone:TONE[i],rnd:r(),id:i}});
  [...o].sort((a,b)=>(a.p[1]*.9-a.p[2]*.55+a.rnd*.12)-(b.p[1]*.9-b.p[2]*.55+b.rnd*.12)).forEach((q,i)=>{q.bud=T.buds+.12*i*1.05;q.open=T.open+T.stagger*i});return o})();
// --- cánh hồng xoắn ốc; độ nở 0..1
const NA=330,NL=13,NP=NA*NL,KEYS=44,cache=[];
// các loại hồng xanh: 0 xanh hoàng gia, 1 xanh băng, 2 xanh trời, 3 xanh đêm, 4 xanh tím; mỗi loại [gốc, thân, mép cánh]
const PETAL=[[[14,26,92],[56,110,240],[150,192,255]],[[60,90,140],[164,198,242],[226,240,255]],[[20,56,112],[84,156,234],[184,222,255]],[[10,18,70],[50,86,204],[124,164,252]],[[36,32,108],[118,122,232],[200,202,255]]];
const roseTone=(()=>{const mk=(d,m,rim)=>{const o=new Float32Array(NP*3);for(let i=0;i<NA;i++)for(let j=0;j<NL;j++){const a=(j+.5)/NL,q=i/NA,k=(i*NL+j)*3;for(let c=0;c<3;c++){let v=mix(d[c],m[c],clamp(a*1.7));v=mix(v,rim[c],clamp((a-.72)*3.6));o[k+c]=mix(v,d[c],.45*(1-q)**2)}}return o};
  return PETAL.map(p=>mk(...p))})();
function petals(open){const key=Math.round(clamp(open)*KEYS);if(cache[key])return cache[key];const e=key/KEYS,pos=new Float32Array(NP*3),nor=new Float32Array(NP*3),spread=34*Math.pow(.2,e),W=1.05,Hh=mix(1.5,.95,smooth(e/.5));
  for(let i=0;i<NA;i++){const th=-1.2+i/(NA-1)*(11.2*Math.PI),lean=Math.PI/2*Math.exp(-Math.max(th,-1)/(spread*Math.PI)),m=((3.6*th)%TAU+TAU)%TAU,wd=1-.5*(1.25*(1-m/Math.PI)**2-.25)**2,s=sin(lean),c=cos(lean);
    for(let j=0;j<NL;j++){const x=(j+.35)/(NL-.4),cup=1.95653*x*x*(1.27689*x-1)**2*s,rr=wd*(x*s+cup*c),y=wd*(x*c-cup*s),k=(i*NL+j)*3;
      // lõi (th nhỏ) đứng, cánh ngoài ngả: hoán đổi trục để cánh trong khép
      const rad=wd*(x*c+cup*s),up=wd*(x*s-cup*c);pos[k]=rad*sin(th)*W;pos[k+1]=up*Hh*.86-.18;pos[k+2]=rad*cos(th)*W}}
  for(let i=0;i<NA;i++)for(let j=0;j<NL;j++){const k=(i*NL+j)*3,a=(Math.min(i+1,NA-1)*NL+j)*3,b=(Math.max(i-1,0)*NL+j)*3,c=(i*NL+Math.min(j+1,NL-1))*3,d=(i*NL+Math.max(j-1,0))*3;
    const ux=pos[a]-pos[b],uy=pos[a+1]-pos[b+1],uz=pos[a+2]-pos[b+2],vx=pos[c]-pos[d],vy=pos[c+1]-pos[d+1],vz=pos[c+2]-pos[d+2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=(y<0?-1:1)*(Math.hypot(x,y,z)||1);const sx=pos[k]*1.15,sy=.45,sz=pos[k+2]*1.15,sl=Math.hypot(sx,sy,sz);x=.6*x/l+.4*sx/sl;y=.6*y/l+.4*sy/sl;z=.6*z/l+.4*sz/sl;const q=Math.hypot(x,y,z)||1;nor[k]=x/q;nor[k+1]=y/q;nor[k+2]=z/q}
  return cache[key]={pos,nor}}

const VS=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const FS=`#version 300 es
precision highp float;uniform sampler2D D,A;uniform vec2 cell,grid,res,off;uniform float n;out vec4 o;
vec4 at(ivec2 c){return any(lessThan(c,ivec2(0)))||any(greaterThanEqual(c,ivec2(grid)))?vec4(0):texelFetch(D,c,0);}
void main(){vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)-off,q=p/cell;ivec2 c=ivec2(floor(q));vec2 f=p-vec2(c)*cell;vec4 d=at(c);
float g=floor(d.a*255.+.5);float a=texelFetch(A,ivec2(int(g)*int(cell.x)+int(f.x),int(f.y)),0).a;
vec3 col=d.rgb*a*1.12;vec3 b=vec3(0);float w=0.;
for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){vec2 e=(vec2(c+ivec2(x,y))+.5-q)*vec2(cell.x/cell.y,1.);float k=exp(-dot(e,e)*.42);vec4 s=at(c+ivec2(x,y));b+=s.rgb*s.rgb*k*(s.a>0.?1.:0.);w+=k;}
b/=w;col+=b*.30;col+=vec3(.012,.008,.014);
o=vec4(col,1);}`;

// nhiễu mượt cho nếp giấy nhàu
const hN=(i,j)=>{let n=Math.imul(i,374761393)+Math.imul(j,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296},noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);return mix(mix(hN(i,j),hN(i+1,j),u),mix(hN(i,j+1),hN(i+1,j+1),u),v)};
window.createBouquet=function(canvas,opt={}){
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'}),g2=gl?null:canvas.getContext('2d');
  const S=build(),NS=S.length/F,CR=new Float32Array(NS);for(let i=0,o=0;i<NS;i++,o+=F)if(S[o+9]===P.WRAP||S[o+9]===P.WRAPRED){const x=S[o],z=S[o+2],d=Math.hypot(x,z),A=Math.atan2(x,z)+4,n=Math.abs(noise(A*7+noise(A*3,d*5)*3,d*3.2)-.5),m=Math.abs(noise(A*16+9,d*9)-.5);CR[i]=(n<.055?.42:1)*(m<.06?.6:1)*(.72+.5*noise(A*4+3,d*4+7))}let cols=0,rows=0,cw,ch,dpr,ox,oy,U=1,midX,midY,atlas,prog,tD,tA,loc,data;
  let zb,cr,cg,cb,li,wt,pt,fr;
  let t=0,running=false,raf=0,last=0,statT=0,letters=0,yawU=0,velU=0,drag=null,idle=0,dead=false,falling=0;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const rs=RNG(21),STARS=[...Array(620)].map(()=>[rs(),rs(),rs(),rs(),rs(),rs()]);
  const rp=RNG(15),POP=ROSES.map(()=>[...Array(12)].map(()=>[rp()*TAU,.35+.7*rp(),.35+.45*rp(),rp()]));
  const rf=RNG(9),FALL=[...Array(18)].map((_,i)=>[rf(),rf(),rf(),rf(),rf(),rf()]);
  function initGL(){const sh=(k,s)=>{const x=gl.createShader(k);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x};
    prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);gl.useProgram(prog);
    loc=k=>gl.getUniformLocation(prog,k);gl.bindVertexArray(gl.createVertexArray());gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    const tex=u=>{const x=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,x);for(const[p,v]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v);return x};tD=tex(0);tA=tex(1);gl.uniform1i(loc('D'),0);gl.uniform1i(loc('A'),1)}
  if(gl){initGL();canvas.addEventListener('webglcontextlost',e=>e.preventDefault());canvas.addEventListener('webglcontextrestored',()=>{initGL();cols=0;resize()})}
  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;dpr=Math.min(2.5,devicePixelRatio||1);const W=Math.round(w*dpr),H=Math.round(h*dpr);
    const css=clamp(Math.min(w/112,h/82),3.6,9);cw=Math.max(4,Math.round(css*dpr));ch=Math.round(cw*1.3);const nc=Math.ceil(W/cw),nr=Math.ceil(H/ch);
    if(canvas.width!==W||canvas.height!==H||nc!==cols||nr!==rows){canvas.width=W;canvas.height=H;cols=nc;rows=nr;const n=cols*rows;zb=new Float32Array(n);cr=new Float32Array(n);cg=new Float32Array(n);cb=new Float32Array(n);li=new Float32Array(n);wt=new Float32Array(n);pt=new Uint8Array(n);fr=new Float32Array(n);data=new Uint8Array(n*4)}
    ox=Math.floor((W-cols*cw)/2);oy=Math.floor((H-rows*ch)/2);U=Math.min(W*.40,H*.45);midX=cols/2;midY=rows*.485;
    const a=document.createElement('canvas');a.width=cw*GL.length;a.height=ch;const x=a.getContext('2d');x.font=`700 ${cw*1.58}px "Roboto Mono","DejaVu Sans Mono",Menlo,Consolas,monospace`;x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';
    [...GL].forEach((c,i)=>{x.save();x.beginPath();x.rect(i*cw,0,cw,ch);x.clip();if(c==='♥'){const X=i*cw,q=ch*.16,w=cw,h=ch*.72;x.beginPath();x.moveTo(X+w/2,q+h);x.bezierCurveTo(X-w*.25,q+h*.45,X+w*.08,q-h*.22,X+w/2,q+h*.24);x.bezierCurveTo(X+w*.92,q-h*.22,X+w*1.25,q+h*.45,X+w/2,q+h);x.fill()}else x.fillText(c,(i+.5)*cw,ch*.54);x.restore()});atlas=a;
    if(gl){gl.viewport(0,0,W,H);gl.activeTexture(gl.TEXTURE1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,a);gl.uniform2f(loc('cell'),cw,ch);gl.uniform2f(loc('grid'),cols,rows);gl.uniform2f(loc('res'),W,H);gl.uniform2f(loc('off'),ox,oy)}
    if(!running)render()}
  // --- chiếu + z-buffer
  const CT=cos(TILT),ST=sin(TILT),CAM=4.6;let cy=1,sy=0,sh=0,L1=[-.5,.68,.54],L2=[0,0,1];
  function splat(x,y,z,nx,ny,nz,r,g,b,part,fresh,gain,amb=0){
    const X=x*cy+z*sy,Z0=z*cy-x*sy,Y=y*CT-Z0*ST,Z=y*ST+Z0*CT,k=CAM/(CAM-Z),c=midX+X*k*U/cw,q=midY-(Y+.13)*k*U/ch;
    if(c<0||q<0||c>=cols||q>=rows)return;const i=(q|0)*cols+(c|0);if(Z<zb[i]-.035)return;
    let NX=nx*cy+nz*sy,NZ0=nz*cy-nx*sy,NY=ny*CT-NZ0*ST,NZ=ny*ST+NZ0*CT;if(NZ<0){NX=-NX;NY=-NY;NZ=-NZ}
    let l=NX*L1[0]+NY*L1[1]+NZ*L1[2],m=NX*L2[0]+NY*L2[1]+NZ*L2[2];l=.20+amb+.62*(l>0?l:0)+.28*(m>0?m*m*m:0);l*=gain;
    if(Z>zb[i]+.035||!pt[i]){zb[i]=Z;cr[i]=r;cg[i]=g;cb[i]=b;li[i]=l;wt[i]=1;pt[i]=part;fr[i]=fresh}
    else{cr[i]+=r;cg[i]+=g;cb[i]+=b;li[i]+=l;wt[i]++;if(Z>zb[i]){zb[i]=Z;pt[i]=part}if(fresh<fr[i])fr[i]=fresh}}
  function statics(){for(let i=0,o=0;i<NS;i++,o+=F){const a=t-S[o+10];if(a<=0)continue;let x=S[o],y=S[o+1],z=S[o+2];const p=S[o+9];
      if(p===P.DARK||p===P.RED||p===P.LEAF||p===P.GOLD){if(a<.75){const e=outBack(a/.75),mx=S[o+11],my=S[o+12],mz=S[o+13],s=.45+.55*e,q=(1-e)*1.15,l=Math.hypot(mx,mz)||1;x=mx+(x-mx)*s+mx/l*q;y=my+(y-my)*s-(1-e)*.25;z=mz+(z-mz)*s+mz/l*q}}
      else if(p===P.FLORET||p===P.BOW){if(a<.35&&p===P.FLORET){const e=outBack(a/.35);x=S[o+11]+(x-S[o+11])*e;y=S[o+12]+(y-S[o+12])*e;z=S[o+13]+(z-S[o+13])*e}
        if(p===P.BOW&&y<WAIST-.08){const d=WAIST-y;x+=.05*d*sin(t*1.3+d*4);z+=.03*d*sin(t*1.7+d*3)}}
      let g=1;if(p===P.GREEN)g=.8;else if(p===P.WRAP||p===P.WRAPRED){g=(.80+.22*Math.hypot(x,z))*CR[i]}else if(p===P.DARK)g=.95;else if(p===P.LEAF)g=1.12;else if(p===P.BOW)g=1.75;else if(p===P.SKIRT)g=1.4;else if(p===P.FLORET)g=.7;
      splat(x,y,z,S[o+3],S[o+4],S[o+5],S[o+6],S[o+7],S[o+8],p,a,g)}}
  function roses(){let n=0;for(const q of ROSES){const a=t-q.bud;if(a<=0)continue;const e=smooth((t-q.open)/T.openDur),{pos,nor}=petals(e);if(e>.9)n++;const col=roseTone[q.tone],rise=outBack(a/.8),s=ROSE*(.74+.26*smooth(e*2))*(.3+.7*rise)*(1+.012*sin(t*1.6+q.id)),h=.02+.05*(1-e)-.22*(1-rise),X=q.X,D=q.d,Z=q.Z,bx=q.p[0]+D[0]*h,by=q.p[1]+D[1]*h,bz=q.p[2]+D[2]*h,part=P.ROSE+q.id;
      const step=e<.12?2:1;for(let i=0;i<NP;i+=step){const k=i*3,u=pos[k]*s,v=pos[k+1]*s,w=pos[k+2]*s,x=nor[k],y=nor[k+1],z=nor[k+2],rd=Math.hypot(pos[k],pos[k+2]),deep=(.72+.42*((i/NP)**.5))*(1-.45*e*clamp((rd-.62)/.38)**1.6);
        splat(bx+X[0]*u+D[0]*v+Z[0]*w,by+X[1]*u+D[1]*v+Z[1]*w,bz+X[2]*u+D[2]*v+Z[2]*w,X[0]*x+D[0]*y+Z[0]*z,X[1]*x+D[1]*y+Z[1]*z,X[2]*x+D[2]*y+Z[2]*z,col[k],col[k+1],col[k+2],part,a,deep*1.05,.24)}}return n}
  // thẻ "I love you <3"
  let tagAt=null;
  function tag(){const a=t-T.tag;tagAt=null;if(a<=0)return;const e=outBack(a/.6),sw=.16*sin(t*1.5)*(1+1.6*Math.exp(-a*1.3)),w=.118*e,h=.40*e,c=cos(sw),s=sin(sw),px=-.03,py=WAIST-.20,pz=.42;
    for(let i=0;i<26;i++)for(let j=0;j<34;j++){const u=(i/25-.5)*2*w,v=-.10-j/33*h,edge=i<2||i>23||j<2||j>31;splat(px+u*c-v*s,py+u*s+v*c,pz,0,.25,1,...(edge?C.cream:[60,54,48]),P.TAG+(edge?1:0),a,edge?1:.6)}
    for(let j=0;j<8;j++){const v=-.10*j/7;splat(px-v*s,py+v*c,pz-.02,0,0,1,...C.gold,P.GOLD,a,1)}
    if(a>.35)tagAt=(v)=>{const V=-.10-v*h,x=px-V*s,y=py+V*c,z=pz,X=x*cy+z*sy,Z0=z*cy-x*sy,k=CAM/(CAM-(y*ST+Z0*CT));return Z0<0?null:[midX+X*k*U/cw,midY-(y*CT-Z0*ST+.13)*k*U/ch,y*ST+Z0*CT]}}
  const set=(c,q,g,r,gg,b)=>{c|=0;q|=0;if(c<0||q<0||c>=cols||q>=rows)return;const i=(q*cols+c)*4;data[i]=clamp(r,0,255);data[i+1]=clamp(gg,0,255);data[i+2]=clamp(b,0,255);data[i+3]=g};
  const free=(c,q)=>c>=0&&q>=0&&c<cols&&q<rows&&!pt[(q|0)*cols+(c|0)];
  function stars(){const TI=[[190,170,255],[130,180,255],[170,225,255],[236,232,240]];
    STARS.forEach((s,i)=>{const x=(s[0]+.012*sin(t*.5+s[5]*TAU))*cols,y=((1+s[1]-(t*.004*(.5+s[3]))%1)%1)*rows,beat=2.5+4.5*s[3],pk=clamp(1-Math.abs(((t/beat+s[4])%1)-.5)*beat/.42),gl=.24+.36*s[5]+.7*pk**1.5,c=TI[s[2]<.16?0:s[2]<.3?1:s[2]<.42?2:3];
      if(free(x,y))set(x,y,pk>.5?G['*']:s[5]>.35?G['+']:G['.'],c[0]*gl,c[1]*gl,c[2]*gl);
      if(i<34&&pk>.05){const L=Math.round(3+7*pk*(.6+.4*s[5]));for(let k=1;k<=L;k++){const f=pk*(1-k/(L+1))**1.3*.75;for(const[dx,dy,ch]of[[0,k,'|'],[0,-k,'|'],[k,0,'-'],[-k,0,'-'],...(k<L*.45?[[k,k,'\\'],[-k,-k,'\\'],[k,-k,'/'],[-k,k,'/']]:[])])if(free(x+dx,y+dy))set(x+dx,y+dy,G[ch],c[0]*f,c[1]*f,c[2]*f)}}})}
  const HA=new Uint8Array(4096);{const r=RNG(3);for(let i=0;i<4096;i++)HA[i]=r()*256}
  function cells(){letters=0;const E=.075;for(let q=0;q<rows;q++)for(let c=0;c<cols;c++){const i=q*cols+c,p=pt[i];if(!p)continue;letters++;const w=wt[i],l=li[i]/w,h=HA[(i*7+q*13)&4095]/255,z=zb[i],f=fr[i];
      let r=cr[i]/w,g=cg[i]/w,b=cb[i]/w,k=.15+1.0*Math.min(l,.80),ch;
      if(p>=P.TAG)ch=p===P.TAG?G[' ']:0;
      const at=(a,bb)=>a<0||bb<0||a>=cols||bb>=rows?-9:pt[bb*cols+a]?zb[bb*cols+a]:-9,th=p>=P.ROSE&&p<P.TAG?.085:E;
      const oc=(c>0&&pt[i-1]!==p&&zb[i-1]>z+.03)+(c<cols-1&&pt[i+1]!==p&&zb[i+1]>z+.03)+(q>0&&pt[i-cols]!==p&&zb[i-cols]>z+.03)+(q<rows-1&&pt[i+cols]!==p&&zb[i+cols]>z+.03);if(oc)k*=p>=P.ROSE&&p<P.TAG?.55:.65;
      const lf=z-at(c-1,q)>th,rt=z-at(c+1,q)>th,up=z-at(c,q-1)>th,dn=z-at(c,q+1)>th;
      if(f<(p===P.GREEN?.12:FLASH)&&p!==P.FLORET){ch=G['+'];const m=1-f/FLASH*.5;r=mix(r,235,m);g=mix(g,232,m);b=mix(b,226,m);k=.78}
      else if(p===P.TAG)ch=0;
      else if(p===P.GOLD)ch=at(c+1,q-1)>-9&&pt[Math.max(0,i-cols+1)]===P.GOLD?G['/']:pt[Math.max(0,i-cols-1)]===P.GOLD?G['\\']:G['~'];
      else if((lf||rt||up||dn)&&p!==P.FLORET&&p!==P.LEAF&&!(p===P.SKIRT&&!(lf&&at(c-1,q)<-8||rt&&at(c+1,q)<-8||dn))){ch=lf&&up?G['/']:rt&&up?G['\\']:lf&&dn?G['\\']:rt&&dn?G['/']:lf?(h<.35?G['(']:G['|']):rt?(h<.35?G[')']:G['|']):up?(h<.5?G['-']:G['_']):G['_'];k*=p>=P.ROSE&&p<P.TAG?.78:1.05;if(p===P.DARK)k*=1.5}
      else{const R=rampOf(p),v=clamp(l*1.02+(h-.5)*.16);ch=R[Math.min(R.length-1,v*R.length|0)]}
      
      const j=i*4;data[j]=Math.min(255,r*k);data[j+1]=Math.min(255,g*k);data[j+2]=Math.min(255,b*k);data[j+3]=ch}
    if(tagAt){const r0=tagAt(.17),rEnd=tagAt(.93);['I','lava','you','♥'].forEach((s,n)=>{const p0=tagAt(.17+n*.2);if(!p0||!r0)return;p0[1]=Math.round(r0[1])+(rows<70?1:2)*n;const b=(t-T.tag)%1.1,beat=Math.exp(-((b/.08)**2))+.55*Math.exp(-(((b-.24)/.08)**2)),x0=Math.round(p0[0]-s.length/2);[...s].forEach((c,m)=>{const x=x0+m,y=p0[1]|0;if(x<0||x>=cols||y<0||y>=rows||zb[y*cols+x]>p0[2]+.06)return;const v=s==='♥'?[255,(40+80*beat),(58+80*beat)]:[232,242,255];set(x,y,G[c],...v)})})}}
  function project(x,y,z){const X=x*cy+z*sy,Z0=z*cy-x*sy,Z=y*ST+Z0*CT,k=CAM/(CAM-Z);return[midX+X*k*U/cw,midY-(y*CT-Z0*ST+.13)*k*U/ch,Z]}
  const front=(c,q,z)=>{c|=0;q|=0;if(c<0||q<0||c>=cols||q>=rows)return false;const i=q*cols+c;return!pt[i]||zb[i]<z};
  function extras(){ROSES.forEach((q,n)=>{const a=t-(q.open+.8*T.openDur);if(a<=0||a>1.4)return;POP[n].forEach(g=>{const v=g[2],x=q.p[0]+q.d[0]*.14+cos(g[0])*v*a,y=q.p[1]+q.d[1]*.14+g[1]*a-.8*a*a,z=q.p[2]+q.d[2]*.14+sin(g[0])*v*a,[c,r,Z]=project(x,y,z),s=(1-a/1.4)**1.2;if(front(c,r,Z))set(c,r,s>.6?G['*']:s>.3?G['+']:G['.'],190*s,222*s,255*s)})});
    falling=0;const pose=[['(',')'],['/',' '],['-',' '],['\\',' '],['{','}'],['<','>'],['~',' ']];FALL.forEach((g,i)=>{const since=t-T.fall-i*.34;if(since<0)return;falling++;const per=6.2,age=since%per,cyc=since/per|0,q=ROSES[(g[0]*19+cyc*7|0)%19],x=q.p[0]*1.08+.16*sin(age*(1.6+g[1])+g[2]*TAU)+(q.p[0]>0?.1:-.1)*age,z=q.p[2]*1.08+.3+.1*age*g[3],y=q.p[1]+.12-.05*age-.062*age*age,[c,r,Z]=project(x,y,z),f=smooth(age/.35)*smooth((per-age)/.9),pp=pose[(age*(2.4+2*g[4])+g[5]*7|0)%7],col=PETAL[q.tone][2];
      pp.forEach((s,k)=>{if(s!==' '&&front(c+k,r,Z))set(c+k,r,G[s],col[0]*f,col[1]*f,col[2]*f)});if(front(c,r+1,Z)&&pp[1]!==' ')set(c,r+1,G['`'],col[0]*f*.5,col[1]*f*.5,col[2]*f*.5)})}
  let opened=0;
  function render(){if(!cols)return;zb.fill(-9);pt.fill(0);data.fill(0);
    const yaw=(reduced?0:-.42*sin(TAU*(t-10.9)/13.4)*smooth((t-.6)/3))+yawU;cy=cos(yaw);sy=sin(yaw);
    const a=.9*sin(t*.5),l=Math.hypot(a,.35,.75);L2=[a/l,.35/l,.75/l];
    statics();opened=roses();tag();cells();stars();extras();
    if(gl){gl.activeTexture(gl.TEXTURE0);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,cols,rows,0,gl.RGBA,gl.UNSIGNED_BYTE,data);gl.drawArrays(gl.TRIANGLES,0,3)}
    else if(g2){g2.fillStyle='#030204';g2.fillRect(0,0,canvas.width,canvas.height);g2.font=`700 ${cw*1.58}px "Roboto Mono",monospace`;g2.textAlign='center';g2.textBaseline='middle';for(let i=0,j=0;i<cols*rows;i++,j+=4)if(data[j+3]){g2.fillStyle=`rgb(${data[j]},${data[j+1]},${data[j+2]})`;g2.fillText(GL[data[j+3]],ox+(i%cols+.5)*cw,oy+((i/cols|0)+.54)*ch)}}}
  function stats(){opt.onStats?.({phase:t<T.grown?'growing':opened<NROSE?'opening':'bloom',growing:Math.min(100,t/T.grown*100),rosesOpen:opened,rosesTotal:NROSE,petals:falling,letters,t})}
  function frame(ts){if(!running)return;raf=requestAnimationFrame(frame);if(ts-last<31)return;const dt=Math.min(.1,(ts-last)/1000);last=ts;t+=dt;
    if(!drag){yawU+=velU*dt;velU*=Math.exp(-1.6*dt);idle+=dt;if(idle>2.5){const k=Math.round(yawU/TAU)*TAU;yawU=k+(yawU-k)*Math.exp(-.9*dt)}}
    render();if(ts-statT>100){statT=ts;stats()}}
  canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:yawU,t:performance.now()};velU=0;try{canvas.setPointerCapture(e.pointerId)}catch{}});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;const n=performance.now(),y=drag.y+(e.clientX-drag.x)/canvas.clientWidth*4.2,d=Math.max(.008,(n-drag.t)/1000);velU=mix(velU,clamp((y-yawU)/d,-6,6),.35);yawU=y;drag.t=n});
  for(const k of['pointerup','pointercancel'])canvas.addEventListener(k,()=>{if(drag){if(performance.now()-drag.t>90)velU=0;drag=null;idle=0}});
  const api={start(){if(dead)return;resize();api.resume()},resume(){if(running||dead)return;running=true;last=performance.now();raf=requestAnimationFrame(frame)},pause(){running=false;cancelAnimationFrame(raf)},
    restart(){t=0;yawU=velU=0;render();stats()},resize,destroy(){dead=true;api.pause()},get time(){return t},
    seek(v){t=v;render();stats()}};
  resize();return api}
})();
