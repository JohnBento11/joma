'use client'
import {useEffect,useState} from 'react'
import Link from 'next/link'
import {usePathname,useRouter} from 'next/navigation'
import {AnimatePresence,motion,MotionConfig} from 'motion/react'
import {LayoutDashboard,Ticket,CheckSquare,CalendarClock,BarChart3,Users,BookOpen,Library,StickyNote,Target,Repeat,FolderKanban,Calendar,Timer,PanelLeft,LogOut,Settings,MoreHorizontal,Search,Zap} from 'lucide-react'
import {createClient} from '@/lib/supabase/client'
import Dock from '@/components/spotify-dock'
import Palette from '@/components/command-palette'
type Item=[string,string,React.ElementType]
const NAV:Record<string,Item[]>={
  corp:[['','Overview',LayoutDashboard],['chamados','Chamados',Ticket],['tarefas','Tarefas',CheckSquare],['prazos','Prazos',CalendarClock],['relatorios','Relatórios',BarChart3],['automacoes','Automações',Zap],['equipe','Equipe',Users]],
  pessoal:[['','Overview',LayoutDashboard],['caderno','Meu caderno',BookOpen],['materias','Matérias',Library],['livros','Livros',BookOpen],['post-its','Post-its',StickyNote],['metas','Metas',Target],['habitos','Hábitos',Repeat],['projetos','Projetos',FolderKanban],['calendario','Calendário',Calendar],['focus','Focus Engine',Timer]]}
const MOBILE:Record<string,string[]>={corp:['','chamados','tarefas','prazos'],pessoal:['','caderno','metas','focus']}
function EnvSwitch({env,id,full,go}:{env:string;id:string;full:boolean;go:(e:string)=>void}){
  return <div className="relative grid grid-cols-2 rounded-lg bg-surface2 p-1">{(['corp','pessoal'] as const).map(e=><button key={e} onClick={()=>go(e)} aria-pressed={env===e} className="relative z-10 py-1.5 text-sm font-medium">
    {env===e&&<motion.span layoutId={id} className="absolute inset-0 -z-10 rounded-md bg-accent" transition={{type:'spring',stiffness:500,damping:38}}/>}
    <span className={env===e?'text-bg':'text-muted'}>{full?(e==='corp'?'Corporativo':'Pessoal'):(e==='corp'?'C':'P')}</span></button>)}</div>
}
export default function Shell({children}:{children:React.ReactNode}){
  const path=usePathname();const router=useRouter();const [open,setOpen]=useState(true);const [sheet,setSheet]=useState(false);const [pal,setPal]=useState(false)
  const env=path.startsWith('/pessoal')?'pessoal':'corp'
  useEffect(()=>{const h=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setPal(p=>!p)}};window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h)},[])
  const go=(e:string)=>{setSheet(false);router.push('/'+e)}
  const out=async()=>{await createClient().auth.signOut();router.push('/login');router.refresh()}
  const href=(slug:string)=>`/${env}${slug?'/'+slug:''}`
  const link=(on:boolean)=>`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${on?'bg-surface2 text-text':'text-muted hover:bg-surface2/60 hover:text-text'}`
  const navLinks=[...NAV[env].map(([s,l])=>({href:href(s),label:l})),{href:'/configuracoes',label:'Configurações'}]
  return <MotionConfig reducedMotion="user"><div data-env={env} className="flex h-dvh flex-col text-text md:flex-row">
    <motion.aside animate={{width:open?248:68}} transition={{duration:.2,ease:[.2,.8,.2,1]}} className="hidden shrink-0 flex-col overflow-hidden border-r border-line bg-surface/90 md:flex">
      <div className="flex h-14 items-center justify-between px-4">{open&&<span className="text-lg font-semibold tracking-tight">JOMA</span>}
        <button aria-label="Recolher menu" onClick={()=>setOpen(!open)} className="rounded-md p-1.5 text-muted hover:text-text"><PanelLeft size={18}/></button></div>
      <div className="mx-3 mb-3"><EnvSwitch env={env} id="pill-d" full={open} go={go}/></div>
      <button onClick={()=>setPal(true)} title="Buscar (Ctrl+K)" className={link(false)+' mx-3 mb-2'}><Search size={18} className="shrink-0"/>{open&&<><span className="flex-1 text-left">Buscar</span><kbd className="rounded border border-line px-1.5 text-[10px]">Ctrl K</kbd></>}</button>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">{NAV[env].map(([s,l,Icon])=><Link key={s} href={href(s)} title={l} className={link(path===href(s))}><Icon size={18} className="shrink-0"/>{open&&l}</Link>)}</nav>
      <div className="space-y-0.5 border-t border-line p-3">
        <Link href="/configuracoes" title="Configurações" className={link(path==='/configuracoes')}><Settings size={18} className="shrink-0"/>{open&&'Configurações'}</Link>
        <button title="Sair" onClick={out} className={link(false)+' w-full'}><LogOut size={18} className="shrink-0"/>{open&&'Sair'}</button></div>
    </motion.aside>
    <div className="flex min-h-0 min-w-0 flex-1 flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className="flex items-center justify-between gap-2 border-b border-line bg-surface/90 px-4 pb-2 pt-[calc(env(safe-area-inset-top)+.5rem)] md:hidden">
        <span className="text-lg font-semibold tracking-tight">JOMA</span>
        <button aria-label="Buscar" onClick={()=>setPal(true)} className="ml-auto rounded-md p-2 text-muted"><Search size={20}/></button>
        <div className="w-44"><EnvSwitch env={env} id="pill-m" full go={go}/></div></header>
      <motion.main key={path} initial={{opacity:0,y:14,filter:'blur(6px)'}} animate={{opacity:1,y:0,filter:'blur(0px)'}} transition={{duration:.45,ease:[.2,.8,.2,1]}} className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4 md:p-8">{children}</motion.main>
      <Dock/></div>
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] md:hidden">
      {MOBILE[env].map(s=>{const [,l,Icon]=NAV[env].find(i=>i[0]===s)!;const on=path===href(s);return <Link key={s} href={href(s)} className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${on?'text-text':'text-muted'}`}><Icon size={22}/>{l}</Link>})}
      <button onClick={()=>setSheet(true)} className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] text-muted"><MoreHorizontal size={22}/>Mais</button></nav>
    <AnimatePresence>
      {sheet&&<motion.div key="bd" className="fixed inset-0 z-40 bg-black/60 md:hidden" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setSheet(false)}/>}
      {sheet&&<motion.div key="sh" drag="y" dragConstraints={{top:0,bottom:0}} dragElastic={{top:0,bottom:.6}} onDragEnd={(_,i)=>{if(i.offset.y>90)setSheet(false)}} initial={{y:'100%'}} animate={{y:0}} exit={{y:'100%'}} transition={{type:'spring',damping:32,stiffness:320}} className="fixed inset-x-0 bottom-0 z-50 max-h-[80dvh] overflow-y-auto rounded-t-2xl border-t border-line bg-surface p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] md:hidden">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line"/>
        <div className="grid grid-cols-2 gap-2">{NAV[env].map(([s,l,Icon])=><Link key={s} href={href(s)} onClick={()=>setSheet(false)} className={link(path===href(s))+' min-h-12'}><Icon size={20}/>{l}</Link>)}</div>
        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3"><Link href="/configuracoes" onClick={()=>setSheet(false)} className={link(false)+' min-h-12'}><Settings size={20}/>Configurações</Link><button onClick={out} className={link(false)+' min-h-12'}><LogOut size={20}/>Sair</button></div>
      </motion.div>}
    </AnimatePresence>
    <motion.div key={env} aria-hidden className="pointer-events-none fixed inset-0 z-[5] bg-bg" initial={{opacity:.75}} animate={{opacity:0}} transition={{duration:.9,ease:'easeOut'}}/>
    <Palette env={env} open={pal} onClose={()=>setPal(false)} nav={navLinks}/>
  </div></MotionConfig>
}
