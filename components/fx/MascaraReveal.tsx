'use client'
import {useEffect,useRef,type ReactNode} from 'react'
export default function MascaraReveal({antes,depois,altura='240vh'}:{antes:ReactNode;depois:ReactNode;altura?:string}){
  const box=useRef<HTMLDivElement>(null),fixo=useRef<HTMLDivElement>(null),cima=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const el=box.current,fx=fixo.current,ant=cima.current
    if(!el||!fx||!ant)return
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){ant.style.clipPath='circle(0% at 50% 50%)';return}
    let raf=0
    const upd=()=>{
      raf=0
      const r=el.getBoundingClientRect(),total=r.height-fx.offsetHeight
      const p=total>0?Math.min(1,Math.max(0,-r.top/total)):0
      ant.style.clipPath=`circle(${150-p*150}% at 50% 50%)`
    }
    const on=()=>{if(!raf)raf=requestAnimationFrame(upd)}
    upd()
    window.addEventListener('scroll',on,{passive:true});window.addEventListener('resize',on)
    return()=>{window.removeEventListener('scroll',on);window.removeEventListener('resize',on);if(raf)cancelAnimationFrame(raf)}
  },[])
  return <div ref={box} className="relative" style={{height:altura}}>
    <div ref={fixo} className="sticky top-4 h-[70vh] overflow-hidden rounded-xl border border-line">
      <div className="absolute inset-0 flex items-center justify-center text-2xl font-semibold"
        style={{background:'linear-gradient(140deg,#EAF1F4,#BFE3E5)',color:'#183746'}}>{depois}</div>
      <div ref={cima} className="absolute inset-0 flex items-center justify-center text-2xl font-semibold text-white"
        style={{background:'linear-gradient(140deg,#183746,#0F2530)',clipPath:'circle(150% at 50% 50%)'}}>{antes}</div>
    </div>
  </div>
}
