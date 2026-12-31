/* Tiếng pháo hoa: tự tạo bằng toán, không cần file âm thanh.
   Fireworks.boom(pan,size) = tiếng nổ + lách tách, Fireworks.rise(pan,giây) = tiếng rít bay lên. */
(()=>{
const SR=44100,rand=(a,b)=>a+Math.random()*(b-a);
function boomData(sr=SR){const n=sr*2.6|0,d=new Float32Array(n),f0=rand(85,125),f1=rand(34,44),dec=rand(.2,.3),tail=rand(.5,.75),cr=Math.random()<.85?rand(.4,.65):0;let ph=0,lp=0,lp2=0,rum=0,hp=0,pk=0;
  const pops=[];if(cr)for(let i=0,k=rand(35,70);i<k;i++)pops.push([(.28+Math.pow(Math.random(),1.3)*1.3)*sr|0,rand(.25,1)]);
  for(let i=0;i<n;i++){const t=i/sr,w=Math.random()*2-1;ph+=6.2832*(f1+(f0-f1)*Math.exp(-t*14))/sr;
    const c=.06+.5*Math.exp(-t*7);lp+=(w-lp)*c;lp2+=(lp-lp2)*c;rum+=(w-rum)*.018;
    d[i]=Math.min(1,t*700)*(Math.sin(ph)*Math.exp(-t/dec)*.95+lp2*Math.exp(-t/.24)*2.8+rum*Math.exp(-t/tail)*2.4)}
  for(const[s,a]of pops){const L=sr*rand(.004,.014)|0;hp=0;for(let i=0;i<L*4&&s+i<n;i++){const w=Math.random()*2-1,h=w-hp;hp=w;d[s+i]+=h*Math.exp(-i/L)*a*cr*.85*(1-s/n)}}
  for(let i=0;i<n;i++){d[i]=Math.tanh(d[i]*1.3)*Math.min(1,(n-i)/(sr*.25));pk=Math.max(pk,Math.abs(d[i]))}for(let i=0;i<n;i++)d[i]*=.9/pk;return d}
function riseData(sr=SR){const n=sr*1.1|0,d=new Float32Array(n),a=rand(620,820),b=rand(1500,2100),v=rand(18,26);let ph=0,lp=0;
  for(let i=0;i<n;i++){const u=i/n,t=i/sr;ph+=6.2832*(a+(b-a)*Math.pow(u,.7)+28*Math.sin(t*v*6.28))/sr;lp+=((Math.random()*2-1)-lp)*.35;
    d[i]=(Math.sin(ph)*.55+lp*.6)*Math.min(1,u*6)*Math.pow(1-u,.8)}return d}
let ac=null,out=null,booms=[],rises=[],on=false,vol=.8,live=0;
function unlock(){try{if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
      try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}                   // iPhone: vẫn có tiếng khi gạt nút im lặng
      ac=new A;out=ac.createGain();out.gain.value=0;const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;c.release.value=.3;out.connect(c);c.connect(ac.destination);
      const mk=(f)=>{const d=f(ac.sampleRate),b=ac.createBuffer(1,d.length,ac.sampleRate);b.getChannelData(0).set(d);return b};
      setTimeout(()=>{for(let i=0;i<5;i++)setTimeout(()=>{booms.push(mk(boomData));if(i<3)rises.push(mk(riseData))},i*60)},50)}
    if(ac.state!=='running'&&!document.hidden)ac.resume()?.catch?.(()=>{})}catch(e){console.warn('sound',e)}}
function play(list,gain,rate,pan,dur){if(!on||!ac||ac.state!=='running'||!list.length||live>24||document.hidden)return;
  const s=ac.createBufferSource(),g=ac.createGain(),t=ac.currentTime;s.buffer=list[Math.random()*list.length|0];s.playbackRate.value=rate;g.gain.value=gain;s.connect(g);
  if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=Math.max(-.8,Math.min(.8,pan));g.connect(p);p.connect(out)}else g.connect(out);
  live++;s.onended=()=>{live--;g.disconnect()};s.start(t);if(dur)s.stop(t+dur)}
window.Fireworks={unlock,set volume(v){vol=v},
  active(v){on=v;if(ac){out.gain.cancelScheduledValues(ac.currentTime);out.gain.setTargetAtTime(v?vol:0,ac.currentTime,v?.02:.12);if(v)unlock()}},
  boom(pan,size=1){play(booms,Math.min(1,.62*size)*rand(.75,1),rand(.85,1.2)/Math.sqrt(size),pan)},
  rise(pan,sec){play(rises,rand(.07,.12),1.1/Math.max(.35,sec),pan)},
  get _debug(){return{ac,out,on,live,n:booms.length}},_data:{boomData,riseData}};
addEventListener('click',unlock,true);addEventListener('touchend',unlock,true);addEventListener('keydown',unlock,true);
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()});
})();
