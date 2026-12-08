'use client'
import Link from 'next/link'
import {useEffect,useRef} from 'react'
import {Caveat,DM_Sans} from 'next/font/google'
const dm=DM_Sans({subsets:['latin'],weight:['400','500','600','700']})
const cav=Caveat({subsets:['latin'],weight:['500','600','700']})
type Coluna={titulo:string;links:{rotulo:string;href:string}[]}
export default function RodapeJoma({colunas,videoSrc,ano=new Date().getFullYear()}:{colunas:Coluna[];videoSrc?:string;ano?:number}){
  const svg=useRef<SVGSVGElement>(null),txt=useRef<SVGTextElement>(null)
  useEffect(()=>{
    const ajustar=()=>{
      const s=svg.current,t=txt.current
      if(!s||!t)return
      try{const b=t.getBBox();s.setAttribute('viewBox',`${b.x} ${b.y} ${b.width} ${b.height}`)}catch(e){}
    }
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(ajustar);else window.addEventListener('load',ajustar)
    window.addEventListener('resize',ajustar)
    return()=>{window.removeEventListener('resize',ajustar);window.removeEventListener('load',ajustar)}
  },[])
  return <section className={`${dm.className} px-6 pb-12 pt-12`}>
    <div className="mx-auto grid max-w-[1150px] items-stretch gap-4 md:grid-cols-[350px_1fr]">
      <div className="relative flex min-h-[340px] flex-col justify-between gap-10 overflow-hidden rounded-[28px] p-8 text-white md:gap-0"
        style={{background:'linear-gradient(160deg,#0B6B73 0%,#124A5A 55%,#183746 100%)',boxShadow:'0 12px 40px rgba(24,55,70,.25)'}}>
        {videoSrc&&<video className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover" autoPlay muted loop playsInline preload="auto" src={videoSrc}/>}
        <div className="relative z-10 flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg text-base font-bold"
            style={{background:'rgba(255,255,255,.15)',border:'1.5px solid rgba(255,255,255,.85)',letterSpacing:'-.02em'}}>J</span>
          <span className="text-[22px] font-bold" style={{letterSpacing:'-.02em'}}>JOMA</span>
        </div>
        <p className="relative z-10 mb-7 mt-auto text-[19px] leading-[1.45]">Your personal {'&'} corporate<br/>
          <span style={{color:'rgba(255,255,255,.65)'}}>workspace.</span></p>
        <p className={`${cav.className} relative z-10 text-[17px] font-semibold`} style={{color:'rgba(255,255,255,.9)',letterSpacing:'.3px'}}>Corporativo e Pessoal</p>
      </div>
      <div className="relative flex flex-col justify-between rounded-[28px] p-10 max-sm:p-6"
        style={{background:'#EAF1F4',boxShadow:'0 4px 20px rgba(0,0,0,.04)'}}>
        <div className="absolute -top-7 right-3 z-10 flex flex-col items-start gap-1.5 sm:-top-9 sm:right-10">
          <div className="grid h-[72px] w-[72px] -rotate-[10deg] place-items-center rounded-[22px] sm:h-24 sm:w-24"
            style={{background:'linear-gradient(135deg,#4CC3CA 0%,#008C95 55%,#0B5E66 100%)',
              boxShadow:'inset 3px 3px 8px rgba(255,255,255,.35),inset -3px -3px 12px rgba(0,0,0,.18),8px 14px 28px rgba(0,100,110,.35)'}}>
            <span className="rotate-[10deg] text-[32px] font-bold leading-none text-white sm:text-[42px]"
              style={{letterSpacing:'-.04em',textShadow:'0 3px 6px rgba(0,0,0,.25)'}}>J</span>
          </div>
          <div className="mt-1 flex -rotate-[4deg] items-center gap-1.5" style={{color:'#9AAFB8'}}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 20 C 6 14, 10 9, 18 5"/><path d="M18 5 L 12 5"/><path d="M18 5 L 18 11"/></svg>
            <span className={`${cav.className} whitespace-nowrap text-xl font-semibold`}>Bora focar?</span>
          </div>
        </div>
        <div className="flex gap-[72px] pt-2 max-sm:gap-10">
          {colunas.map(c=><div key={c.titulo}>
            <h3 className={`${cav.className} mb-[18px] text-2xl font-semibold italic`} style={{color:'#9AAFB8'}}>{c.titulo}</h3>
            {c.links.map(l=><Link key={l.href} href={l.href} className="mb-3.5 block text-sm font-semibold text-text transition-colors hover:text-accent">{l.rotulo}</Link>)}
          </div>)}
        </div>
        <div className="mt-12 flex items-end justify-between max-sm:flex-col max-sm:items-start max-sm:gap-6">
          <p className="text-[12.5px] font-medium" style={{color:'#9AAFB8'}}>© {ano} JOMA. Todos os direitos reservados.</p>
          <p className="text-[15px] leading-[1.45] text-muted">Seu espaço de trabalho.<br/>
            <strong className="block text-[19px] font-bold text-text">Organize tudo no JOMA.</strong></p>
        </div>
      </div>
    </div>
    <div aria-hidden="true" className="pointer-events-none relative z-0 mx-auto -mt-[60px] max-w-[1150px] select-none leading-[0]">
      <svg ref={svg} viewBox="180 95 640 175" preserveAspectRatio="xMidYMid meet" className="block h-auto w-full overflow-visible">
        <text ref={txt} x="500" y="240" textAnchor="middle" fontSize="320"
          style={{fontFamily:dm.style.fontFamily,fontWeight:700,letterSpacing:'-.03em',fill:'rgba(24,55,70,.05)'}}>JOMA</text>
      </svg>
    </div>
  </section>
}
