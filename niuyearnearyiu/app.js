(()=>{'use strict';
const C=window.CARD_CONFIG,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const Q=new URLSearchParams(location.search),RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
document.title=C.title||document.title;

/* ---------- nền đỏ rượu ---------- */
(()=>{const c=el('canvas'),r=rng(7);c.width=720;c.height=405;const g=c.getContext('2d');g.fillStyle='#63272a';g.fillRect(0,0,720,405);
  for(let i=0;i<240;i++){const x=r()*720,y=r()*405,R=25+r()*90,h=g.createRadialGradient(x,y,0,x,y,R),k=r()<.5?'74,24,28':'126,56,56';h.addColorStop(0,`rgba(${k},.09)`);h.addColorStop(1,`rgba(${k},0)`);g.fillStyle=h;g.fillRect(x-R,y-R,2*R,2*R)}
  const d=g.getImageData(0,0,720,405);for(let i=0;i<d.data.length;i+=4){const n=(r()-.5)*7;d.data[i]+=n;d.data[i+1]+=n*.7;d.data[i+2]+=n*.7}g.putImageData(d,0,0);
  const b=$('#bg');b.style.backgroundImage=`url(${c.toDataURL('image/jpeg',.9)})`;
  for(let i=0;i<30;i++){const s=el('i'),w=8+r()*r()*34;s.style.cssText=`left:${r()*100}%;top:${r()*100}%;width:${w}px;height:${w*1.15}px;--d:${7+r()*10}s;--x:${(r()-.5)*70}px;--y:${-20-r()*70}px;animation-delay:${-r()*15}s`;b.append(s)}})();

/* ---------- giấy răng cưa ---------- */
function tear(p){const w=p.offsetWidth,h=p.offsetHeight;if(!w)return;
  const r=rng(+p.dataset.seed),k=Math.max(.45,Math.min(1.5,Math.min(innerWidth/1440,innerHeight/810))),step=33*k,amp=15*k,pts=[];
  const side=(L,f)=>{const n=Math.max(4,Math.round(L/step));for(let i=0;i<n;i++){
    const a=(i+(i?(r()-.5)*.24:0))/n*L,m=(i+.5+(r()-.5)*.16)/n*L,e=(i+1)/n*L,o=i?(-2+(r()-.5)*7)*k:-3*k,q=amp*(i&&i<n-1?.8+r()*.4:.5);
    pts.push(f(a,o));for(const t of[.35,.7])pts.push(f(a+(m-a)*t+(r()-.5)*2.4*k,o+(q-o)*t+(r()-.5)*2.6*k));
    pts.push(f(m,q),f(m+(e-m)*.5+(r()-.5)*2.4*k,q*.5+(r()-.5)*2.6*k))}};
  side(w,(a,d)=>[a,d]);side(h,(a,d)=>[w-d,a]);side(w,(a,d)=>[w-a,h-d]);side(h,(a,d)=>[d,h-a]);
  let s=$('.torn',p);if(!s){s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('class','torn');s.setAttribute('aria-hidden','true');p.prepend(s)}
  s.setAttribute('viewBox',`0 0 ${w} ${h}`);s.innerHTML=`<path fill="#fbdfc9" d="M${pts.map(q=>q.map(v=>v.toFixed(1)).join(' ')).join('L')}Z"/>`}
const ro=new ResizeObserver(es=>es.forEach(e=>tear(e.target)));$$('.paper').forEach(p=>ro.observe(p));

/* ---------- gõ chữ ---------- */
function typer(node,paras,cps=42){node.classList.add('tw');node.textContent='';
  const ps=[].concat(paras).map(t=>{const p=node.tagName==='P'?node:el('p'),a=el('span'),b=el('s');p.append(a,b);if(p!==node)node.append(p);return{t,a,b}});
  let id=0;const tot=ps.reduce((n,p)=>n+p.t.length,0);
  const set=n=>{for(const p of ps){const k=Math.max(0,Math.min(p.t.length,n));p.a.textContent=p.t.slice(0,k);p.b.textContent=p.t.slice(k);n-=p.t.length}};
  return{play(delay=0){cancelAnimationFrame(id);if(RM)return set(tot);set(0);const t0=performance.now()+delay;(function f(t){const n=Math.floor((t-t0)/1000*cps);if(n>0)set(n);if(n<tot)id=requestAnimationFrame(f)})(performance.now())},
    end(){cancelAnimationFrame(id);set(tot)}}}

/* ---------- 1. mở đầu ---------- */
const O=$('#s-open');let openT,dl=3.1;C.opening.lines.forEach((t,i,a)=>{const p=el('p','',t),d=.18+t.length*.021;p.style.setProperty('--t',d+'s');p.style.setProperty('--d',dl+'s');dl+=d+.16;if(i===a.length-1)p.append(el('b','','♥\uFE0E'));$('.msg').append(p)});
$('.note h2').textContent=C.opening.before.heading;
const opening={enter(step){clearTimeout(openT);const[a,b]=$$('.sheet',O);a.inert=step===1;b.inert=step===0;
    if(step===0){O.classList.remove('open','go','ready0','ready');void O.offsetWidth;requestAnimationFrame(()=>O.classList.add('open'));openT=setTimeout(()=>O.classList.add('ready0'),RM?50:2100)}
    else{O.classList.remove('ready');O.classList.add('open','go');openT=setTimeout(()=>O.classList.add('ready'),RM?50:5800)}},leave(){}};

/* ---------- 2. postcard ---------- */
const PC=$('#s-post');$('.say',PC).textContent=C.postcard.text;for(const k of['to','from','place'])$(`[data-f=${k}]`).textContent=C.postcard[k];
let bq=null,bqStarted=false,postTimer;const post={enter(){
    if(!bq&&window.createBouquet)try{bq=window.createBouquet($('#bouquet'))}catch(e){console.warn('bouquet',e)}
    if(!bq)return;bq.resize?.();clearTimeout(postTimer);postTimer=setTimeout(()=>{if(bqStarted)bq.resume();else{bqStarted=true;bq.start()}},RM?0:450)},
  leave(){clearTimeout(postTimer);if(bqStarted)bq.pause()},
  reset(){if(bqStarted){bq.restart();bq.pause()}}};

/* ---------- 3. hình ---------- */
const H=$('#s-photos'),NTH=['đầu tiên','thứ hai','thứ ba'];$('h2',H).textContent=C.photos.heading;
function print({src,caption},i,tag='button'){const b=el(tag,'print'),pic=el('span','pic'),im=new Image;if(tag==='button')b.setAttribute('aria-label','Phóng to tấm hình '+NTH[i]+(caption?': '+caption:''));b.style.cssText=`--r:${[-3,1.6,-1.8][i]}deg;--dl:${.5+i*.8}s`;im.alt='Tấm hình '+NTH[i];im.src=src;pic.append(im);b.append(pic);if(caption)b.append(el('span','cap',caption));return b}
const box=$('#box');let last;const closeBox=()=>{if(box.hidden)return;box.hidden=true;last?.focus()};
C.photos.items.slice(0,3).forEach((it,i)=>{const b=print(it,i);b.onclick=()=>{last=b;$('figure',box).replaceChildren(print(it,i,'div'));box.hidden=false;$('.close',box).focus()};$('.prints').append(b)});
box.onclick=e=>{if(!e.target.closest('.print,.full'))closeBox()};
let shownT;const photos={enter(){shownT=setTimeout(()=>H.classList.add('shown'),3200)},leave(){clearTimeout(shownT);H.classList.remove('shown');closeBox()}};

/* ---------- 4. thư ---------- */
const L=$('#s-letter'),lt=C.letter,ruled=$('.ruled'),sc=$('.let-r');$('h2',L).textContent=lt.heading;
{const im=new Image;im.src=lt.photo;im.alt='';const b=$('.snap');b.append(im);b.onclick=()=>{last=b;const f=new Image;f.src=lt.photo;f.className='full';f.alt='Tấm hình trong thư';$('figure',box).replaceChildren(f);box.hidden=false;$('.close',box).focus()}}
[[lt.greeting,'g'],...lt.body.map(t=>[t,'']),[lt.signature,'c sg']].forEach(([t,c])=>ruled.append(el('p',c,t.trim())));
const more=()=>sc.classList.toggle('more',sc.scrollHeight-sc.scrollTop-sc.clientHeight>8);sc.addEventListener('scroll',more,{passive:true});new ResizeObserver(more).observe(sc);
const letter={enter(){setTimeout(more,60)},leave(){closeBox()},reset(){sc.scrollTop=0}};

/* ---------- 5. countdown ---------- */
const K=$('#s-count'),cd=C.countdown,BEAT=cd.beat||1.15,film=$('#film'),g=film.getContext('2d',{alpha:false}),vid=$('#vid');
$('.fin h2').textContent=cd.finalHeading;
const ex=cd.extra||{},vid2=$('#vid2'),wordsP=$('.words');$('.open2').textContent=ex.button||'';
const PAL=['#fbdfc9','#e2525c','#a92a38','#e8b872','#8fc4ae','#f0a59c','#6b2a30','#3f1c22','#8a7b74','#241218'];
const CH=' .,:;-_|/\\+*=oO0Q8S$&#@~',FILL='S$Q80&#';
let P=null,warp=[],cols,rows,cw,ch,dpr,atlas,ax,ay,G,stars,sky,masks={},raf=0,mode='',f0=0,startAt=0,parts=[],nextFw=0,lastF=0,useVideo=!!cd.video,clipT=0;
K.style.setProperty('--clip',(cd.videoSize||.6)*100);
function layout(){const w=innerWidth,h=innerHeight;dpr=Math.min(2,devicePixelRatio||1);cw=Math.max(6,Math.round(Math.min(w/150,h/52)));ch=Math.round(cw*1.72);cols=Math.ceil(w/cw);rows=Math.ceil(h/ch);
  ax=Math.round(cw*dpr);ay=Math.round(ch*dpr);film.width=Math.round(w*dpr);film.height=Math.round(h*dpr);mid.width=Math.ceil(w/3);mid.height=Math.ceil(h/3);glow.width=Math.ceil(w/9);glow.height=Math.ceil(h/9);mg.imageSmoothingQuality=gg.imageSmoothingQuality=g.imageSmoothingQuality='high';
  atlas=el('canvas');atlas.width=ax*CH.length;atlas.height=ay*PAL.length;const a=atlas.getContext('2d');a.font=`700 ${cw*1.6*dpr}px 'Roboto Mono',monospace`;a.textAlign='center';a.textBaseline='middle';
  PAL.forEach((c,y)=>{a.fillStyle=c;[...CH].forEach((k,x)=>{a.save();a.beginPath();a.rect(x*ax,y*ay,ax,ay);a.clip();a.fillText(k,(x+.5)*ax,(y+.53)*ay);a.restore()})});
  P=null;G=new Int16Array(cols*rows);masks={};const r=rng(12);stars=[...Array(Math.round(cols*rows/45))].map(()=>[r()*cols|0,r()*rows*.92|0,r()*9,2+r()*4,r()]);
  sky=[];let x=0;while(x<cols){const bw=5+r()*10|0,bh=3+r()*r()*rows*.2|0,s=r();for(let i=0;i<bw&&x+i<cols;i++)sky[x+i]=[bh,i===0,i===bw-1,s,(bw>>1)===i&&s>.7];x+=bw}}
const glow=el('canvas'),gg=glow.getContext('2d',{alpha:false}),mid=el('canvas'),mg=mid.getContext('2d',{alpha:false});
const put=(x,y,c,p)=>{x=Math.floor(x);y=Math.floor(y);if(x>=0&&y>=0&&x<cols&&y<rows)G[y*cols+x]=CH.indexOf(c)+p*64};
// chữ lớn -> lưới ký tự: ruột đặc, viền bằng nét gạch
function mask(t,hf,wf){const key=t+hf;if(masks[key])return masks[key];const c=el('canvas');c.width=cols;c.height=rows;const m=c.getContext('2d',{willReadFrequently:true});m.fillStyle='#fff';m.textAlign='center';
  let px=rows*hf*ch/.7;const F=()=>{m.font=`900 ${px}px 'Archivo Wide'`;try{m.fontStretch='expanded'}catch{}};F();const w=m.measureText(t).width;if(w>cols*cw*wf){px*=cols*cw*wf/w;F()}
  m.setTransform(1/cw,0,0,1/ch,0,0);m.fillText(t,cols*cw/2,rows*ch*(mode==='finale'?(innerHeight<450?.31:.4):.44)+px*.35);
  const d=m.getImageData(0,0,cols,rows).data,o=[],v=(x,y)=>x<0||y<0||x>=cols||y>=rows?0:d[(y*cols+x)*4+3]/255;
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){if(v(x,y)<.35)continue;const gx=v(x+1,y)-v(x-1,y),gy=v(x,y+1)-v(x,y-1);let k='';
    if(Math.hypot(gx,gy)>.55)k=Math.abs(gx)>2*Math.abs(gy)?'|':Math.abs(gy)>2*Math.abs(gx)?(gy>0?'-':'_'):(gx*gy>0?'/':'\\');o.push([x,y,k])}
  return masks[key]=o}
const clear=m=>{for(const[x,y]of m)for(let o=-1;o<2;o++)if(x+o>=0&&x+o<cols)G[y*cols+x+o]=0};
function drawMask(m,a,t,edge,fills){for(const[x,y,k]of m){const h=((x*73856093^y*19349663)>>>0)%997/997;
    if(a<1&&h>a){if(h<a+.25)put(x,y,'.',8);continue}
    if(k){put(x,y,k,edge);continue}const l=Math.sin(x*.09+y*.14-t*1.6);put(x,y,FILL[Math.floor(h*7+t*1.5+h*9)%7],fills[l>.45?0:l>-.5?1:2])}}
const FW=window.Fireworks;if(FW&&cd.fireworksVolume!=null)FW.volume=cd.fireworksVolume;
function boom(x,y,s=1){if(mode==='finale')FW?.boom((x/cols-.5)*1.5,s);const n=(RM?60:90)*s|0,k=[0,1,3,4,5][Math.random()*5|0],k2=Math.random()<.4?0:k,ring=Math.random()<.35;
  for(let i=0;i<n;i++){const u=Math.random()*2-1,a=Math.random()*6.283,q=Math.sqrt(1-u*u),v=(13+(ring?0:Math.random()*6))*s;parts.push({x,y,vx:Math.cos(a)*q*v*1.72,vy:u*v,t:0,l:1.3+Math.random()*1.1,c:i%3?k:k2})}}
function rocket(){const x=cols*(.1+Math.random()*.8),ty=rows*(.12+Math.random()*.33);parts.push({r:1,x,y:rows*.84,ty,t:0});if(mode==='finale')FW?.rise((x/cols-.5)*1.5,(.84-ty/rows)/.75)}
function particles(dt){const old=parts;parts=[];for(const p of old){p.t+=dt;
    if(p.r){p.y-=dt*rows*.75;put(p.x,p.y,'|',0);put(p.x,p.y+1,':',3);put(p.x,p.y+2,'.',8);if(p.y<=p.ty)boom(p.x,p.y,.75+Math.random()*.6);else parts.push(p);continue}
    const d=Math.exp(-1.9*dt);p.vx*=d;p.vy=p.vy*d+4.2*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;const q=p.t/p.l;if(q>=1)continue;parts.push(p);
    if(q<.6)for(const b of[.05,.1])put(p.x-p.vx*b,p.y-p.vy*b,b<.1&&q<.35?'+':'.',p.c===0?3:p.c===1?2:p.c);
    put(p.x,p.y,q<.25?'@':q<.45?'#':q<.65?'*':q<.82?'+':'.',q>.75?(p.c===1?2:8):p.c)}}
function drawStars(t){for(const[x,y,p,b,z]of stars){const k=Math.max(0,1-Math.abs(((t/b+p)%1)-.5)*7);
    if(k>.75&&z>.8){put(x,y,'+',0);put(x-1,y,'-',8);put(x+1,y,'-',8);put(x,y-1,'|',8);put(x,y+1,'|',8)}else put(x,y,k>.3?'+':'.',k>.3?(z<.1?1:z<.2?4:0):z<.5?7:8)}}
function scene(t){const gy=rows-Math.max(3,Math.ceil($('#bar').offsetHeight*.7/ch));
  drawStars(t);
  for(let x=0;x<cols;x++){const[h,l,r,s,an]=sky[x],top=gy-h;if(an)put(x,top-1,'|',6);
    for(let y=top;y<gy;y++){let c=':',p=9;if(y===top){c='_';p=6}else if(l||r){c='|';p=6}else if((x+y*3)%4===0&&(x*31+y*57+(s*99|0))%7<3){c='o';p=(x*13+y*7)%11<3?3:6}put(x,y,c,p)}
    put(x,gy,'=',6);
    for(let y=gy+1;y<rows;y++){const m=2*gy-y;if(m>=top&&Math.sin(x*.7+y*2+t*1.4)>.1)put(x,y,'~',(x*13+y*7)%11<2?2:7);else put(x,y,Math.sin(x*.3+y*3-t)>.86?'-':' ',7)}}}
/* đếm ngược 10 → 0: một đàn ký tự bay từ số này sang số kia, mỗi số một kiểu */
const eio=x=>x<=0?0:x>=1?1:x<.5?4*x*x*x:1-(2-2*x)**3/2,rx=()=>cols/2,ry=()=>rows*.46;
const FX={
  10:(p,e)=>[p.tx,p.ty-(1-e)*(rows*.6+p.h*rows*.9)],                                             // mưa ký tự
  9:(p,e)=>pol(p,e,(1-e)*4.2,1+.5*Math.sin(e*3.14)),                                             // lốc xoáy
  8:(p,e)=>[lerp(p.sx,p.tx,e),lerp(p.sy,p.ty,e)+Math.sin(p.tx*.16+e*9)*(1-e)*9],                 // sóng
  7:(p,e)=>{const k=Math.sin(e*3.14)*(.5+p.h);return[lerp(p.sx,p.tx,e)+(p.sx-rx())*k*1.7,lerp(p.sy,p.ty,e)+(p.sy-ry())*k*1.4]},   // vỡ tung
  6:(p,e)=>[lerp(p.ty%2?-cols*.3-p.h*30:cols*1.3+p.h*30,p.tx,e),p.ty],                           // từng hàng trượt vào
  5:(p,e)=>pol(p,e,(1-e)*-2.4,1+(1-e)*3.2,1),                                                    // rơi vào hố xoắn
  4:(p,e)=>[lerp(p.sx,p.tx,e)+Math.sin(e*8+p.h*20)*(1-e)*14,lerp(p.sy-rows*.35*(1-p.h),p.ty,e)], // cánh hoa bay
  3:(p,e)=>[rx()+(p.tx-rx())*(e*1.0+.9*Math.sin(e*3.14)*e),ry()+(p.ty-ry())*(e+.9*Math.sin(e*3.14)*e)],   // nổ ra từ tâm
  2:(p,e)=>{const a=(1-e)*6.283;return[rx()+(lerp(p.sx,p.tx,e)-rx())*Math.cos(a),lerp(p.sy,p.ty,e)+(p.tx-rx())*Math.sin(a)*.12]},   // lật 3D
  1:(p,e)=>e<.5?[lerp(p.sx,rx()+(p.h-.5)*2,eio(e*2)),lerp(p.sy,rows*p.q,eio(e*2))]:[lerp(rx()+(p.h-.5)*2,p.tx,eio(e*2-1)),lerp(rows*p.q,p.ty,eio(e*2-1))],   // khép thành một tia sáng
  0:(p,e)=>pol(p,e,(1-e)*6.8,1+.35*Math.sin(e*3.14))};                                           // quỹ đạo
const lerp=(a,b,t)=>a+(b-a)*t;
function pol(p,e,tw,k,own){const as=ch/cw,x0=(own?p.tx:p.sx)-rx(),y0=((own?p.ty:p.sy)-ry())*as,x1=p.tx-rx(),y1=(p.ty-ry())*as,x=lerp(x0,x1,e),y=lerp(y0,y1,e),c=Math.cos(tw)*k,s=Math.sin(tw)*k;return[rx()+x*c-y*s,ry()+(x*s+y*c)/as]}
const DIG=n=>mask(String(n),.62,.74);
function setDigit(n){const m=DIG(n),N=Math.min(2600,Math.max(...[10,8].map(v=>DIG(v).length))),r=rng(n*77+5),off=r()*m.length|0,st=m.length>1?(m.length*.618|0)||1:1,old=P;P=[];
  for(let i=0;i<N;i++){const[tx,ty,k]=m[(off+i*st+(i/m.length|0))%m.length],o=old&&old[i];P.push({sx:o?o.x:r()*cols,sy:o?o.y:-r()*rows,tx,ty,k,h:r(),q:r(),x:0,y:0})}P.n=n;if(!warp.length)warp=[...Array(240)].map(()=>[r()*6.283,r(),r()])}
function backdrop(n,p,t){const X=rx(),Y=ry(),as=ch/cw,sp=.12+(10-n)*.05;                          // sao lao ra ngoài, càng về 0 càng nhanh
  for(const w of warp){const z=(w[1]+t*sp*(.5+w[2]))%1,R=z*z*rows*1.5+3,x=X+Math.cos(w[0])*R*as,y=Y+Math.sin(w[0])*R,c=z<.35?'.':z<.7?'+':'*';put(x,y,c,z<.35?6:z<.7?2:w[2]>.8?5:1);
    if(z>.5)for(let k=1;k<=1+(10-n)*.5;k++)put(X+Math.cos(w[0])*(R-k)*as,Y+Math.sin(w[0])*(R-k),'.',k<3?2:6)}
  for(let j=0;j<(n<4?3:1);j++){const q=p*1.25-j*.13;if(q<=0||q>=1)continue;const R=(1-(1-q)**2)*rows*.95,c=q<.35?'#':q<.6?'=':q<.8?'-':'.',N=Math.ceil(R*as*6.5);
    for(let i=0;i<N;i++){const a=i/N*6.283;put(X+Math.cos(a)*R*as,Y+Math.sin(a)*R,c,q<.35?1:q<.75?2:6)}}}
function digit(n,p,t){if(!P||P.n!==n)setDigit(n);const m=DIG(n),fl=n===4?'o*~+O':n===10?'0Q8S$':'S$Q80&#+*';backdrop(n,p,t);
  const out=n===0&&p>.74?(p-.74)/.26:0,A=.5;
  if(out){for(const q of P){const e=out*out,a=out*3+q.h,x=lerp(q.tx,rx(),e),y=lerp(q.ty,ry(),e);put(x+Math.sin(a*6)*(1-e)*out*6,y,out>.7?'@':'#',out>.6?0:1)}return}   // số 0 sụp vào một điểm
  if(p<A+.06){for(const q of P){const e=eio((p/A-q.h*.28)/.72),[x,y]=FX[n](q,e);
      if(e>0&&e<.97&&q.q<.5){const[bx,by]=FX[n](q,Math.max(0,e-.05));put(bx,by,n===10?'|':'.',6)}
      q.x=x;q.y=y;put(x,y,e>.96&&q.k?q.k:fl[(q.q*97+t*9|0)%fl.length],e>.96?(q.k?0:1):q.h<.25?5:q.h<.6?1:2)}}
  if(p>=A){const hold=(p-A)/(1-A);clear(m);drawMask(m,Math.min(1,.55+hold*6),t,0,n<=3?[0,5,1]:[5,1,2]);
    const pk=Math.max(0,1-hold*4);if(pk>0)for(const[x,y,k]of m)if(k&&((x*7+y*13)%5)/5<pk)put(x+(x<rx()?-1:1),y,'*',0)}
  for(const q of P)if(p>=A){q.x=q.tx;q.y=q.ty}}
function flush(){g.fillStyle='#050308';g.fillRect(0,0,film.width,film.height);for(let i=0,y=0;y<rows;y++)for(let x=0;x<cols;x++,i++){const v=G[i];if(v&63)g.drawImage(atlas,(v&63)*ax,(v>>6)*ay,ax,ay,x*ax,y*ay,ax,ay)}
  mg.drawImage(film,0,0,mid.width,mid.height);gg.drawImage(mid,0,0,glow.width,glow.height);g.globalCompositeOperation='lighter';g.globalAlpha=.55;g.drawImage(glow,0,0,film.width,film.height);g.globalAlpha=1;g.globalCompositeOperation='source-over'}   // quầng sáng nhẹ quanh chữ
function frame(ts){raf=requestAnimationFrame(frame);if(!G||ts-lastF<(RM?200:30))return;const dt=Math.min(.08,(ts-lastF)/1000);lastF=ts;const t=ts/1000;
  if(mode==='film'&&ts>=startAt+11*BEAT*1000)toClip();G.fill(0);
  if(mode==='film'){const el=Math.max(0,(ts-startAt)/1000/BEAT),n=10-Math.floor(el);if(n>=0)digit(n,RM?.9*(n>0||el%1<.7):el%1,t)}
  else if(mode==='clip'){backdrop(2,(t-f0)/1.3%1,t);if(!RM&&t>nextFw){const s=Math.random()<.5;boom(cols*(s?.04+Math.random()*.16:.8+Math.random()*.16),rows*(.12+Math.random()*.65),.8);nextFw=t+.45+Math.random()*.5}particles(dt)}
  else if(mode==='words'||mode==='clip2')drawStars(t);
  else if(mode==='finale'){const e=t-f0;scene(t);
    if(RM){if(!parts.length)[[.18,.25],[.82,.24],[.5,.12]].forEach(([x,y])=>boom(cols*x,rows*y));particles(parts[0]?.t<.6?dt:0)}
    else{if(t>nextFw){rocket();if(e<9)rocket();nextFw=t+(e<9?.32:.9)+Math.random()*(e<9?.35:.9)}particles(dt)}
    if(e>.7){const w=innerWidth>innerHeight,m=mask('2027',w?(innerHeight<450?.29:.34):.3,w?.62:.88);clear(m);drawMask(m,RM?1:Math.min(1,(e-.7)/1.4),t,0,[0,5,1])}}
  flush()}
function setMode(m){mode=m;FW?.active(m==='finale');for(const k of['film','finale','clip','words','clip2'])K.classList.toggle('m-'+k,k===m);
  if(m==='finale'){f0=performance.now()/1000;parts=[];nextFw=0;if(!RM)[.24,.76,.5].forEach((x,i)=>boom(cols*x,rows*(.3+.1*(i%2)),1.35))}
  $('.fin').inert=m!=='finale';bar()}
function play(){stopVid();K.classList.remove('opened');P=null;warp=[];startAt=performance.now()+350;setMode('film')}
/* hai video. 1: sau số 0, từ tâm xoay đảo lớn dần. 2: sau nút "Open this". Hết video thì tắt hẳn rồi về Happy New Year */
const unm=$('.unmute');let cur=null,begun=false;
function stopVid(){clearTimeout(clipT);cur=null;vid.pause();vid2.pause();K.classList.remove('in','out');unm.hidden=true}
function endClip(){if(!cur||K.classList.contains('out'))return;clearTimeout(clipT);if(mode==='clip2')K.classList.add('opened');cur.pause();K.classList.add('out');clipT=setTimeout(()=>{stopVid();setMode('finale')},RM?250:650)}
// hiện xong hoàn toàn (đứng yên ở khung hình đầu) rồi mới bắt đầu chạy và phát tiếng
function show(v,m){f0=performance.now()/1000;parts=[];nextFw=0;setMode(m);cur=v;begun=false;v.pause();v.muted=false;try{v.currentTime=0}catch{}
  K.classList.add('in');clipT=setTimeout(()=>begin(v),RM?400:m==='clip'?4350:850)}
function begin(v){begun=true;clipT=setTimeout(()=>{stopVid();setMode('finale')},15000);          // mạng quá chậm: không để màn hình treo
  if(document.hidden)return;
  v.play().catch(e=>{if(e.name!=='NotAllowedError'||cur!==v)return;v.muted=true;unm.hidden=false;v.play().catch(()=>{})})}
const toClip=()=>useVideo?show(vid,'clip'):setMode('finale');
[vid,vid2].forEach((v,i)=>{v.onplaying=()=>{if(cur!==v||!begun)return v.pause();clearTimeout(clipT)};v.onended=()=>{if(cur===v)endClip()};
  v.onloadedmetadata=()=>{if(v.videoHeight)v.style.setProperty('--ar',v.videoWidth/v.videoHeight)};
  v.onerror=()=>{if(!i)useVideo=false;if(cur===v){stopVid();setMode('finale')}}});
unm.onclick=()=>{if(cur)cur.muted=false;unm.hidden=true};
// iPhone chỉ cho video có tiếng tự chạy nếu nó được nạp ngay trong một lần chạm
if(useVideo){vid.poster=cd.video.replace(/\.\w+$/,'.jpg');vid.src=cd.video;addEventListener('click',()=>vid.load(),{once:true,capture:true})}
(ex.text||'').split(/\s+/).forEach((w,i)=>{if(i)wordsP.append(' ');const n=el('i','',w);n.style.setProperty('--i',i);wordsP.append(n)});
$('.open2').hidden=!ex.video;
$('.open2').onclick=()=>{vid2.poster=ex.video.replace(/\.\w+$/,'.jpg');vid2.src=ex.video;vid2.load();setMode('words');clipT=setTimeout(()=>show(vid2,'clip2'),600+wordsP.children.length*450+1700)};
$('.skip').onclick=()=>mode==='film'?toClip():endClip();
const count={enter(){layout();lastF=0;play();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)},leave(){cancelAnimationFrame(raf);stopVid();mode='';FW?.active(false)},seek(e){startAt=performance.now()-e*BEAT*1000}};

/* ---------- điều hướng ---------- */
const STEPS=[[O,opening,0],[O,opening,1],[PC,post],[H,photos],[L,letter],[K,count]],FIRST=[0,2,3,4,5];let at=-1;
const pr=FIRST.map((s,i)=>{const li=el('li'),b=el('button');b.setAttribute('aria-label','Phần '+(i+1));b.onclick=()=>go(s);li.append(b);$('.prog').append(li);return li});
function bar(){$('#bar .star').classList.toggle('off',at<2||at===5);$('.restart').classList.toggle('off',at!==5||mode!=='finale');$('.back').classList.toggle('off',at<=0);
  pr.forEach((l,i)=>{const on=at>=FIRST[i]&&(i===4||at<FIRST[i+1]);l.classList.toggle('on',on);l.firstChild.toggleAttribute('aria-current',on)})}
function go(n){n=Math.max(0,Math.min(STEPS.length-1,n));if(n===at)return;const old=STEPS[at],nw=STEPS[n];if(old&&(old[0]!==nw[0]||n<at))old[1].leave();at=n;
  for(const s of new Set(STEPS.map(x=>x[0]))){s.classList.toggle('on',s===nw[0]);s.inert=s!==nw[0]}nw[1].enter(nw[2]);bar()}
$$('[data-next]').forEach(b=>b.onclick=()=>go(at+1));$('.back').onclick=()=>go(at-1);$('.restart').onclick=()=>{post.reset();letter.reset();go(0)};
addEventListener('keydown',e=>{if(e.key==='Escape')return closeBox();if(!box.hidden||e.target===vid||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowRight')go(at+1);else if(e.key==='ArrowLeft')go(at-1)});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(at===5){parts=[];layout()}if(at===2)bq?.resize?.()},120)});
document.addEventListener('visibilitychange',()=>{if(at===2&&bqStarted)document.hidden?bq.pause():bq.resume();if(at===5&&cur&&begun)document.hidden?cur.pause():cur.play().catch(()=>{})});
Promise.race([Promise.all([...document.fonts].map(f=>f.load().catch(()=>{}))),new Promise(r=>setTimeout(r,2500))]).then(()=>{$$('.paper').forEach(tear);const s=+Q.get('scene');go(s>=1&&s<=5?FIRST[s-1]+(s===1&&Q.get('step')==='2'?1:0):0);if(s===5&&Q.get('at'))count.seek(+Q.get('at'))});
})();
