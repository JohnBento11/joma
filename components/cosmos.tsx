'use client'
import {useEffect,useRef} from 'react'
import {usePathname} from 'next/navigation'
// ---- Ajustes rápidos ----
const INTENSITY=1                    // intensidade do movimento e das partículas (0 a 1)
const IMAGEM=0.85                    // brilho da imagem de fundo (0 a 1)
const RESPEITAR_MOVIMENTO_REDUZIDO=false // true = obedece à opção "reduzir movimento" do Windows/celular
const FOTO='/universo-hd.webp'
const FOTO_STARS:number[][]=[[0.9282,0.6068],[0.9175,0.8002],[0.8272,0.9352],[0.82,0.5239],[0.7667,0.7651],[0.6657,0.3082],[0.6292,0.7088],[0.628,0.6482],[0.6136,0.9341],[0.5873,0.237],[0.5407,0.8576],[0.4821,0.9766],[0.4617,0.0553],[0.4228,0.813],[0.3953,0.5802],[0.3888,0.4357],[0.3397,0.6652],[0.3224,0.4187],[0.2129,0.1753],[0.2087,0.864],[0.1645,0.4793],[0.1507,0.2306],[0.0592,0.4538],[0.9169,0.3688],[0.7536,0.0808],[0.497,0.3698],[0.1788,0.1424],[0.0311,0.6961],[0.0066,0.0414],[0.3535,0.2402],[0.1633,0.0701],[0.372,0.458],[0.3583,0.1296],[0.9868,0.4155],[0.2081,0.7343],[0.2596,0.5313],[0.1005,0.3029],[0.2344,0.0574],[0.7327,0.56],[0.805,0.238],[0.6872,0.5133],[0.5335,0.4888],[0.1035,0.865],[0.262,0.3826],[0.0108,0.7365],[0.689,0.2625],[0.4862,0.7768],[0.2913,0.1945],[0.9707,0.796],[0.5449,0.1764],[0.8888,0.1467],[0.6328,0.0925],[0.2823,0.3103],[0.5969,0.3858],[0.2141,0.9883],[0.2374,0.6026],[0.7895,0.3071],[0.442,0.6684],[0.9288,0.0797],[0.9055,0.1105],[0.2368,0.8215],[0.6902,0.1626],[0.5419,0.9437]]
const CORE=[0.7416,0.4272]
type RGB=[number,number,number]
const rgba=(c:RGB,a:number)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`
const mix=(a:RGB,b:RGB,t:number):RGB=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t].map(Math.round) as RGB
export default function Cosmos(){
  const ref=useRef<HTMLCanvasElement>(null),target=useRef(0),path=usePathname()
  target.current=path.startsWith('/pessoal')?1:0
  useEffect(()=>{
    const cv=ref.current;if(!cv)return
    const ctx=cv.getContext('2d');const neb=document.createElement('canvas'),nctx=neb.getContext('2d')
    if(!ctx||!nctx)return
    const reduce=RESPEITAR_MOVIMENTO_REDUZIDO&&window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const small=window.innerWidth<768
    let s=20261202;const rnd=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
    const GRAY:RGB=[37,43,53],PETROL:RGB=[38,59,74],SILVER:RGB=[174,184,197]
    const img=new Image();let ready=false
    img.onload=()=>{ready=true;if(reduce)frame(20000,0)};img.src=FOTO
    const sprite=document.createElement('canvas');sprite.width=sprite.height=64
    {const sc=sprite.getContext('2d');if(sc){const g=sc.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(220,227,236,1)');g.addColorStop(.2,'rgba(220,227,236,.45)');g.addColorStop(.6,'rgba(220,227,236,.08)');g.addColorStop(1,'rgba(220,227,236,0)');sc.fillStyle=g;sc.fillRect(0,0,64,64)}}
    const blobs=Array.from({length:small?7:10},(_,i)=>({fx:.1+rnd()*.8,fy:.1+rnd()*.8,r:.22+rnd()*.28,ax:.04+rnd()*.07,ay:.04+rnd()*.07,sx:.00004+rnd()*.00006,sy:.00003+rnd()*.00006,sr:.00005+rnd()*.00007,ph:rnd()*6.28,ph2:rnd()*6.28,rot:rnd()*3.14,sq:.45+rnd()*.35,a:.12+rnd()*.1,kind:i%2}))
    const twinkle=FOTO_STARS.map((_,i)=>({sp:(.5+rnd()*1.5)*.001,ph:rnd()*6.28,k:.7+rnd()*.9,big:i<14}))
    const stars=Array.from({length:small?45:85},()=>{const z=rnd();return {x:rnd(),y:rnd(),z,r:.9+rnd()*1.5,a:.18+rnd()*.5,sp:(.4+rnd()*1.6)*.001,ph:rnd()*6.28,vx:(1.5e-6+z*5e-6),vy:(.4e-6+z*1.5e-6)}})
    const dust=Array.from({length:small?18:36},()=>({x:rnd(),y:rnd(),vx:(rnd()-.5)*.000008,vy:(rnd()-.5)*.000005,r:2+rnd()*3,a:.04+rnd()*.09,ph:rnd()*6.28}))
    const orbit=Array.from({length:small?60:120},(_,i)=>{const p=.12+Math.pow(rnd(),.8)*.88;return {p,th:(i%2)*Math.PI+p*5+(rnd()-.5)*.6,a:.04+.08*(1-p),r:2.5+rnd()*2}})
    const waves:{x:number;y:number;t0:number}[]=[]
    let W=0,H=0,dpr=1,nw=0,nh=0,vig:CanvasGradient|null=null,mx=0,my=0,px=0,py=0,tone=0,lastNeb=-1e9,nextWave=7000,last=0,raf=0,moved=-1e9
    const resize=()=>{W=window.innerWidth;H=window.innerHeight;dpr=Math.min(window.devicePixelRatio||1,2)
      cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)
      nw=Math.ceil(W/3);nh=Math.ceil(H/3);neb.width=nw;neb.height=nh
      vig=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.4,W/2,H/2,Math.max(W,H)*.8);vig.addColorStop(0,'rgba(3,4,6,0)');vig.addColorStop(1,'rgba(3,4,6,.55)')
      lastNeb=-1e9;if(reduce)frame(20000,0)}
    const drawNeb=(t:number)=>{
      nctx.clearRect(0,0,nw,nh)
      const gray=mix(GRAY,[30,45,58],tone),petA=.7+.45*tone
      for(const b of blobs){
        const x=(b.fx+Math.sin(t*b.sx+b.ph)*b.ax)*nw,y=(b.fy+Math.cos(t*b.sy+b.ph2)*b.ay)*nh,rad=b.r*Math.max(nw,nh)*(1+.14*Math.sin(t*b.sr+b.ph))
        const col=b.kind===0?gray:PETROL,a=b.kind===0?b.a:b.a*petA
        nctx.save();nctx.translate(x,y);nctx.rotate(b.rot+t*.00001);nctx.scale(1,b.sq)
        const g=nctx.createRadialGradient(0,0,0,0,0,rad);g.addColorStop(0,rgba(col,a*INTENSITY));g.addColorStop(.55,rgba(col,a*.45*INTENSITY));g.addColorStop(1,rgba(col,0))
        nctx.fillStyle=g;nctx.fillRect(-rad,-rad,rad*2,rad*2);nctx.restore()}}
    function frame(t:number,dt:number){
      if(!reduce){const auto=t-moved>6000;const tx=auto?Math.sin(t/9000)*.18:mx,ty=auto?Math.cos(t/11000)*.12:my;px+=(tx-px)*.04;py+=(ty-py)*.04}
      tone+=(target.current-tone)*.03
      if(t-lastNeb>90){drawNeb(t);lastNeb=t}
      const M=Math.max(W,H),c=ctx!
      const dot=(x:number,y:number,r:number,a:number)=>{c.globalAlpha=a;c.drawImage(sprite,x-r,y-r,r*2,r*2)}
      c.clearRect(0,0,W,H);c.globalAlpha=1;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
      c.drawImage(neb,-W*.04-px*20,-H*.04-py*20,W*1.08,H*1.08)
      if(ready){
        const iw=img.naturalWidth,ih=img.naturalHeight,sc=Math.max(W/iw,H/ih)*(1.12+.02*Math.sin(t/41000)),dw=iw*sc,dh=ih*sc
        const fx=W<H?.72:.6,A=.022*W+24,B=.018*H+24
        const lx=Math.max(0,(dw-W)/2-A),ly=Math.max(0,(dh-H)/2-B)
        const x0=(W-dw)/2+Math.max(-lx,Math.min(lx,(.5-fx)*dw))-px*40+Math.sin(t/26000)*.022*W
        const y0=(H-dh)/2+Math.max(-ly,Math.min(ly,(.5-.45)*dh))-py*40+Math.cos(t/33000)*.018*H
        const X=Math.min(0,Math.max(W-dw,x0)),Y=Math.min(0,Math.max(H-dh,y0))
        c.globalCompositeOperation='lighter';c.globalAlpha=IMAGEM;c.drawImage(img,X,Y,dw,dh);c.globalCompositeOperation='source-over'
        FOTO_STARS.forEach(([u,v],i)=>{const sx=X+u*dw,sy=Y+v*dh;if(sx<-20||sy<-20||sx>W+20||sy>H+20)return
          const w=twinkle[i],pulse=.5+.5*Math.sin(t*w.sp+w.ph),r=(w.big?10:7)*w.k
          dot(sx,sy,r,(.05+.4*pulse)*INTENSITY)})
        const gx=X+CORE[0]*dw,gy=Y+CORE[1]*dh,R=.21*dw,ct=Math.cos(-.42),st=Math.sin(-.42)
        c.save();c.translate(gx,gy);c.rotate(-.42);c.scale(1,.42);c.globalAlpha=(.06+.06*Math.sin(t/3200))*INTENSITY;c.drawImage(sprite,-R*.55,-R*.55,R*1.1,R*1.1);c.restore()
        for(const q of orbit){const a=q.th+t*.00002,lx2=q.p*Math.cos(a)*R,ly2=q.p*Math.sin(a)*R*.36
          dot(gx+lx2*ct-ly2*st,gy+lx2*st+ly2*ct,q.r,q.a*INTENSITY)}}
      for(const q of stars){q.x=(q.x+q.vx*dt)%1;q.y=(q.y+q.vy*dt)%1
        const f=20+q.z*90,x=((q.x*W-px*f)%W+W)%W,y=((q.y*H-py*f)%H+H)%H,pulse=.7+.3*Math.sin(t*q.sp+q.ph)
        dot(x,y,q.r,q.a*pulse*INTENSITY)}
      for(const d of dust){d.x=(d.x+d.vx*dt+1)%1;d.y=(d.y+d.vy*dt+1)%1
        const x=((d.x*W-px*110)%W+W)%W,y=((d.y*H-py*110)%H+H)%H;dot(x,y,d.r,d.a*(.7+.3*Math.sin(t*.0007+d.ph))*INTENSITY)}
      c.globalAlpha=1
      if(!reduce&&t>=nextWave){waves.push({x:(.2+rnd()*.6)*W,y:(.2+rnd()*.6)*H,t0:t});nextWave=t+22000+rnd()*22000}
      for(let i=waves.length-1;i>=0;i--){const w=waves[i],p=(t-w.t0)/8000;if(p>1){waves.splice(i,1);continue}
        const a=.07*(1-p)*(1-p)*INTENSITY,r=p*M*.45;c.beginPath();c.arc(w.x-px*20,w.y-py*20,r,0,Math.PI*2)
        c.strokeStyle=rgba(SILVER,a);c.lineWidth=1;c.stroke();c.strokeStyle=rgba(SILVER,a/4);c.lineWidth=6;c.stroke()}
      if(vig){c.fillStyle=vig;c.fillRect(0,0,W,H)}}
    resize();window.addEventListener('resize',resize)
    const onMove=(e:PointerEvent)=>{mx=e.clientX/W-.5;my=e.clientY/H-.5;moved=performance.now()}
    if(!reduce){window.addEventListener('pointermove',onMove,{passive:true})
      const loop=(t:number)=>{raf=requestAnimationFrame(loop);if(document.hidden||t-last<16)return;const dt=Math.min(100,t-last);last=t;frame(t,dt)}
      raf=requestAnimationFrame(loop)}
    return()=>{cancelAnimationFrame(raf);window.removeEventListener('resize',resize);window.removeEventListener('pointermove',onMove)}
  },[])
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0 h-full w-full"/>
}
