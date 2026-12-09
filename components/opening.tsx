'use client'

import {useCallback,useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {motion,MotionConfig,useMotionValueEvent,useReducedMotion,useScroll,useTransform,type MotionValue} from 'motion/react'
import {ArrowDown,ArrowUpRight,ArrowRight,ScanLine,CalendarClock,Layers3,ShieldCheck} from 'lucide-react'
import {scrollToVideoTime,openingQuality,OPENING_FPS} from '@/lib/opening-scroll'
import {BRAND_EASE,BRAND_MOTION} from '@/lib/brand-motion'

const chapters=[
  {index:'01',eyebrow:'Uma nova maneira de trabalhar',title:['O futuro da','operação.'],accent:'Começa aqui.',description:'Inteligência e organização para transformar cada chamado em uma decisão mais clara.'},
  {index:'02',eyebrow:'Inteligência operacional',title:['Enxergue','além do prazo.'],accent:'Antes que seja tarde.',description:'Identifique necessidades reais, janelas críticas e possíveis gargalos a partir do conteúdo dos chamados.'},
  {index:'03',eyebrow:'Controle com clareza',title:['Menos ruído.','Mais ação.'],accent:'Tudo em um só lugar.',description:'Priorize o que importa, acompanhe providências e conclua atendimentos sem perder o contexto.'},
]

const features=[
  {icon:ScanLine,number:'01',title:'Radar inteligente',text:'O JOMA interpreta descrições, comentários e datas para destacar riscos antes que o prazo seja perdido.'},
  {icon:CalendarClock,number:'02',title:'Necessidade real',text:'Diferencie o vencimento formal de compromissos e janelas operacionais que precisam ser atendidos primeiro.'},
  {icon:Layers3,number:'03',title:'Fluxo de trabalho',text:'Chamados organizados por risco, criação protegida contra duplicação e conclusão em poucos cliques.'},
]

function Scene({chapter,progress,index}:{chapter:typeof chapters[number];progress:MotionValue<number>;index:number}){
  const ranges=index===0?[0,.22,.32]:index===1?[.31,.40,.60,.69]:[.68,.79,1]
  const opacity=useTransform(progress,ranges,index===0?[1,1,0]:index===1?[0,1,1,0]:[0,1,1],{clamp:true})
  const y=useTransform(progress,ranges,index===0?[0,0,-52]:index===1?[58,0,0,-45]:[58,0,0],{clamp:true})
  const labelY=useTransform(progress,ranges,index===0?[0,0,-24]:index===1?[30,0,0,-24]:[30,0,0],{clamp:true})
  return <motion.div style={{opacity,y}} className={`opening-scene opening-scene-${index}`}>
    <motion.div style={{y:labelY}} className="opening-eyebrow"><span>{chapter.index} / 03</span><span className="opening-eyebrow-line"/>{chapter.eyebrow}</motion.div>
    <div className="opening-title">{chapter.title.map(line=><span key={line}>{line}</span>)}</div>
    <div className="opening-accent">{chapter.accent}</div>
    <p className="opening-description">{chapter.description}</p>
  </motion.div>
}
function ChapterProgress({progress}:{progress:MotionValue<number>}){
  return <div className="opening-progress" aria-hidden>
    {chapters.map((chapter,index)=><ProgressSegment key={chapter.index} label={chapter.index} index={index} progress={progress}/>)}
  </div>
}
function ProgressSegment({progress,index,label}:{progress:MotionValue<number>;index:number;label:string}){
  const scaleX=useTransform(progress,[index/3,(index+1)/3],[0,1],{clamp:true})
  return <div className="opening-progress-segment"><span>{label}</span><div><motion.i style={{scaleX}}/></div></div>
}
function Film({progress}:{progress:MotionValue<number>}){
  const video=useRef<HTMLVideoElement>(null)
  const latest=useRef(0)
  const [hasFrame,setHasFrame]=useState(false)
  const fallbackScale=useTransform(progress,[0,1],[1,1.22])
  const fallbackX=useTransform(progress,[0,1],['0%','-3%'])
  const frame=useRef<number|null>(null)
  const failed=useRef(false)
  const mobile=useRef(false)
  const primed=useRef(false)
  const triedAlternate=useRef(false)
  const reduced=useReducedMotion()
  const [source,setSource]=useState<'fullhd30'|'hd30'|null>(null)
  const seekStarted=useRef<number|null>(null)
  const slowSeeks=useRef(0)
  useEffect(()=>{
    if(reduced){setSource(null);return}
    const connection=(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection
    const desktop=window.matchMedia('(min-width: 1024px)').matches
    mobile.current=window.matchMedia('(pointer: coarse)').matches
    triedAlternate.current=false;failed.current=false;setSource(openingQuality({desktop,reduced:!!reduced,saveData:connection?.saveData,effectiveType:connection?.effectiveType}))
  },[reduced])
  const seek=useCallback(()=>{
    frame.current=null
    const v=video.current
    if(!v||failed.current||reduced||(mobile.current&&!primed.current)||v.readyState<1||v.seeking||!Number.isFinite(v.duration))return
    const time=scrollToVideoTime(latest.current,v.duration)
    if(Math.abs(v.currentTime-time)>=.5/OPENING_FPS){try{seekStarted.current=performance.now();v.currentTime=time}catch{seekStarted.current=null}}
  },[reduced])
  const schedule=useCallback(()=>{if(frame.current===null)frame.current=requestAnimationFrame(seek)},[seek])
  const onSeeked=useCallback(()=>{
    setHasFrame(true)
    const started=seekStarted.current
    seekStarted.current=null
    if(source==='fullhd30'&&!mobile.current&&started!==null){
      slowSeeks.current=performance.now()-started>150?slowSeeks.current+1:0
      if(slowSeeks.current>=3){slowSeeks.current=0;setSource('hd30');return}
    }
    schedule()
  },[source,schedule])
  const prime=useCallback(()=>{
    const v=video.current
    if(!v||!source||reduced||!mobile.current||primed.current)return
    v.muted=true
    v.defaultMuted=true
    v.playsInline=true
    v.play().then(()=>{
      if(video.current!==v)return
      v.pause()
      primed.current=true
      setHasFrame(true)
      schedule()
    }).catch(()=>{/* Safari may require a trusted touch; retry on the next gesture. */})
  },[source,reduced,schedule])
  useEffect(()=>{
    setHasFrame(false);primed.current=false;seekStarted.current=null;slowSeeks.current=0;failed.current=false
    const v=video.current
    v?.classList.remove('opening-film-error')
    if(source&&v){v.load();prime()}
    schedule()
    const unlock=()=>prime()
    window.addEventListener('touchstart',unlock,{passive:true})
    window.addEventListener('pointerdown',unlock,{passive:true})
    return()=>{window.removeEventListener('touchstart',unlock);window.removeEventListener('pointerdown',unlock)}
  },[source,schedule,prime])
  useMotionValueEvent(progress,'change',value=>{latest.current=value;schedule()})
  useEffect(()=>{latest.current=progress.get();schedule();return()=>{if(frame.current!==null)cancelAnimationFrame(frame.current);frame.current=null}},[progress,schedule])
  return <div className="opening-film">
    {!hasFrame&&<motion.div aria-hidden className="absolute inset-0 bg-cover bg-center md:hidden" style={{backgroundImage:"url(/media/joma-opening-hd.webp)",scale:reduced?1:fallbackScale,x:reduced?0:fallbackX}}/>}
    <video ref={video} src={source?"/media/joma-opening-"+source+".mp4":undefined} poster={source==='fullhd30'?"/media/joma-opening-fullhd30.webp":"/media/joma-opening-hd.webp"} muted playsInline style={{opacity:hasFrame?1:0}} preload={reduced?"none":"auto"} disablePictureInPicture aria-hidden tabIndex={-1}
      onLoadedMetadata={()=>{prime();schedule()}} onLoadedData={()=>{prime();schedule();if(!mobile.current&&video.current&&latest.current===0)setHasFrame(true)}} onCanPlay={()=>{prime();schedule()}} onSeeked={onSeeked} onError={()=>{if(source&&!triedAlternate.current){triedAlternate.current=true;failed.current=false;setSource(source==='fullhd30'?'hd30':'fullhd30');return}if(source){setHasFrame(false);failed.current=true;video.current?.classList.add('opening-film-error')}}}/>
  </div>
}

export default function Opening(){
  const track=useRef<HTMLElement>(null)
  const {scrollYProgress}=useScroll({target:track,offset:['start start','end end']})
  const reduced=useReducedMotion()
  const progress=scrollYProgress
  return <MotionConfig reducedMotion="user"><main className="opening-page">
    <a href="#conheca" className="opening-skip">Pular apresentação</a>
    <h1 className="sr-only">JOMA — Inteligência que move sua operação</h1>
    <section className="opening-track" ref={track} aria-label="Apresentação cinematográfica do JOMA">
      <div className="opening-stage">
        <Film progress={progress}/>
        <div className="opening-shade"/>
        <header className="opening-header">
          <Link href="/" aria-label="JOMA, início" className="opening-brand"><span className="opening-brand-mark"><span/><span/><span/></span><span>JOMA<span className="opening-brand-dot">.</span></span></Link>
          <div className="opening-header-center"><span className="opening-online"/> INTELLIGENCE ENGINE</div>
          <Link href="/login" className="opening-access">Acessar JOMA <ArrowUpRight size={16} aria-hidden/></Link>
        </header>
        <div className="opening-scenes">{chapters.map((chapter,index)=><Scene key={chapter.index} chapter={chapter} index={index} progress={progress}/>)}</div>
        <div className="opening-static">
          <p className="opening-eyebrow">Inteligência operacional</p>
          <div className="opening-title"><span>O futuro da</span><span>operação.</span></div>
          <div className="opening-accent">Começa aqui.</div>
          <p className="opening-description">Inteligência e organização para transformar cada chamado em uma decisão mais clara.</p>
        </div>
        <footer className="opening-stage-footer">
          <div className="opening-scroll-cue"><span className="opening-scroll-icon"><ArrowDown size={17} aria-hidden/></span><span>ROLE PARA EXPLORAR</span></div>
          <ChapterProgress progress={progress}/>
          <span className="opening-coordinate">JOMA / OPERAÇÃO</span>
        </footer>
      </div>
    </section>

    <section id="conheca" className="opening-details">
      <div className="opening-content">
        <motion.div initial={reduced?false:{opacity:0,y:38}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.3}} transition={{duration:BRAND_MOTION.heroReveal,ease:BRAND_EASE}} className="opening-detail-head">
          <div className="opening-kicker"><span/>O SEU AMBIENTE CORPORATIVO</div>
          <h2>Do chamado à decisão.<br/><em>Sem perder o essencial.</em></h2>
          <p>Uma interface pensada para quem precisa lidar com várias demandas ao mesmo tempo, sem deixar passar informações importantes.</p>
        </motion.div>
        <div className="opening-feature-grid">{features.map((feature,i)=><motion.article key={feature.number} initial={reduced?false:{opacity:0,y:32}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.2}} transition={{duration:.55,delay:reduced?0:BRAND_MOTION.heroStagger[i],ease:BRAND_EASE}} className="opening-feature">
          <div className="opening-feature-top"><feature.icon size={30} strokeWidth={1.5} aria-hidden/><span>{feature.number} / 03</span></div>
          <h3>{feature.title}</h3><p>{feature.text}</p>
          <div className="opening-feature-line"/>
        </motion.article>)}</div>
        <motion.div initial={reduced?false:{opacity:0,y:28}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.3}} transition={{duration:.55,ease:BRAND_EASE}} className="opening-cta">
          <div><div className="opening-kicker"><ShieldCheck size={16} aria-hidden/> AMBIENTE DE TRABALHO</div><h2>Sua próxima decisão<br/>começa agora.</h2><p>Acesse seu espaço de trabalho e veja o que merece atenção.</p></div>
          <Link href="/login" className="opening-cta-button">Entrar no JOMA <ArrowRight size={21} aria-hidden/></Link>
        </motion.div>
        <footer className="opening-bottom"><span className="opening-bottom-brand">JOMA<span>.</span></span><span>Inteligência que move sua operação.</span><Link href="/demo">Demonstração fictícia <ArrowUpRight size={14}/></Link><Link href="/login">Acessar ambiente <ArrowUpRight size={14}/></Link></footer>
      </div>
    </section>
  </main></MotionConfig>
}
