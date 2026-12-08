'use client'
import {useEffect,useState} from 'react'
import {useRouter} from 'next/navigation'
import {startFocus,saveFocus} from '@/lib/plan-actions'
import {inp,F} from '@/components/form-fields'
type Cfg={kind:string;activity:string;goal:string;mode:string;focus:number;rest:number;goalId:string;subjectId:string}
type St={id:string;cfg:Cfg;phase:'focus'|'rest';running:boolean;segStart:number;acc:number;focusMs:number;cycles:number}
const KEY='joma-focus'
const PRE:Record<string,[string,string,number,number]>={p25:['pomodoro','25 min foco / 5 descanso',25,5],p50:['pomodoro','50 min foco / 10 descanso',50,10],custom:['custom','Personalizado',25,5],continuo:['continuo','Cronômetro contínuo',0,0]}
function settle(s:St,now:number):St{
  if(!s.running||s.cfg.mode==='continuo')return s
  let x=s
  for(;;){
    const target=(x.phase==='focus'?x.cfg.focus:x.cfg.rest)*60000,el=x.acc+(now-x.segStart)
    if(target<=0||el<target)return x
    const endAt=x.segStart+(target-x.acc)
    x=x.phase==='focus'?{...x,focusMs:x.focusMs+target,cycles:x.cycles+1,phase:'rest',acc:0,segStart:endAt}:{...x,phase:'focus',acc:0,segStart:endAt}
  }
}
const elapsed=(s:St,now:number)=>s.acc+(s.running?Math.max(0,now-s.segStart):0)
const focusMs=(s:St,now:number)=>s.focusMs+(s.phase==='focus'?elapsed(s,now):0)
const clock=(ms:number)=>{const t=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(t/3600),m=Math.floor(t%3600/60),sec=t%60,p=(n:number)=>String(n).padStart(2,'0');return h?`${h}:${p(m)}:${p(sec)}`:`${p(m)}:${p(sec)}`}
export default function Focus({goals,subjects}:{goals:{id:string;name:string}[];subjects:{id:string;name:string}[]}){
  const router=useRouter()
  const [st,setSt]=useState<St|null>(null),[now,setNow]=useState(0),[err,setErr]=useState(''),[busy,setBusy]=useState(false)
  const [preset,setPreset]=useState('p25'),[kind,setKind]=useState('estudo'),[activity,setActivity]=useState(''),[goal,setGoal]=useState('')
  const [cf,setCf]=useState(25),[cr,setCr]=useState(5),[goalId,setGoalId]=useState(''),[subjectId,setSubjectId]=useState('')
  useEffect(()=>{try{const r=localStorage.getItem(KEY);if(r){const p=JSON.parse(r) as St;if(p&&p.id&&p.cfg)setSt(p)}}catch{}},[])
  useEffect(()=>{try{if(st)localStorage.setItem(KEY,JSON.stringify(st));else localStorage.removeItem(KEY)}catch{}},[st])
  useEffect(()=>{setNow(Date.now());const i=setInterval(()=>setNow(Date.now()),500);return()=>clearInterval(i)},[])
  useEffect(()=>{if(st&&st.running){const x=settle(st,now);if(x!==st)setSt(x)}},[now])
  useEffect(()=>{if(!st||!st.running)return;const i=setInterval(()=>{void saveFocus(st.id,Math.floor(focusMs(st,Date.now())/1000),false,false)},30000);return()=>clearInterval(i)},[st?.id,st?.running,st?.phase])
  const target=st&&st.cfg.mode!=='continuo'?(st.phase==='focus'?st.cfg.focus:st.cfg.rest)*60000:0
  const shown=st?(target?target-elapsed(st,now):elapsed(st,now)):0
  useEffect(()=>{if(st&&st.running)document.title=`${clock(shown)} · JOMA`;return()=>{document.title='JOMA'}},[st?.running,Math.floor(shown/1000)])
  const start=async()=>{
    setErr('');const [mode,,pf,pr]=PRE[preset];const focus=preset==='custom'?cf:pf,rest=preset==='custom'?cr:pr
    if(mode!=='continuo'&&(!(focus>=1)||!(rest>=1)))return setErr('Informe minutos válidos (mínimo 1).')
    setBusy(true);const cfg:Cfg={kind,activity:activity.trim(),goal:goal.trim(),mode,focus,rest,goalId,subjectId}
    const r=await startFocus({kind,activity:cfg.activity,goal:cfg.goal,mode,focus,goalId,subjectId});setBusy(false)
    if(!r.ok||!r.id)return setErr(r.error??'Erro ao iniciar.')
    setSt({id:r.id,cfg,phase:'focus',running:true,segStart:Date.now(),acc:0,focusMs:0,cycles:0})}
  const pause=()=>st&&setSt({...st,running:false,acc:elapsed(st,Date.now())})
  const resume=()=>st&&setSt({...st,running:true,segStart:Date.now()})
  const finish=async()=>{if(!st)return;const secs=Math.floor(focusMs(st,Date.now())/1000)
    const done=secs>=(st.cfg.mode==='continuo'?60:st.cfg.focus*60);setBusy(true)
    const r=await saveFocus(st.id,secs,true,done);setBusy(false)
    if(!r.ok)return setErr(r.error??'Erro ao salvar. Tente de novo.')
    setSt(null);router.refresh()}
  if(st)return <div className="grid min-h-[60vh] place-items-center rounded-xl border border-line bg-surface p-6 text-center"><div className="space-y-5">
    <p className="text-sm text-muted">{st.cfg.mode==='continuo'?'Foco contínuo':st.phase==='focus'?`Foco · ciclo ${st.cycles+1}`:'Descanso'}</p>
    <p className="text-7xl font-semibold tabular-nums tracking-tight md:text-8xl" role="timer">{clock(shown)}</p>
    <div><p className="font-medium">{st.cfg.activity||'Sessão de foco'}</p>{st.cfg.goal&&<p className="text-sm text-muted">Objetivo: {st.cfg.goal}</p>}</div>
    {err&&<p role="alert" className="text-sm text-red-400">{err}</p>}
    <div className="flex flex-wrap justify-center gap-2">
      {st.running?<button onClick={pause} className="min-w-28 rounded-lg border border-line px-5 py-3 text-sm font-medium">Pausar</button>:<button onClick={resume} className="min-w-28 rounded-lg bg-accent px-5 py-3 text-sm font-semibold text-bg">Retomar</button>}
      <button disabled={busy} onClick={finish} className="min-w-28 rounded-lg border border-red-500/40 px-5 py-3 text-sm text-red-300 disabled:opacity-50">Encerrar</button>
      <button onClick={()=>void document.documentElement.requestFullscreen?.()} className="rounded-lg border border-line px-4 py-3 text-sm text-muted">Tela cheia</button></div>
    <p className="text-xs text-muted">Foco acumulado: {clock(focusMs(st,now))}</p></div></div>
  return <div className="grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 xl:grid-cols-4">
    <F l="Tipo"><select value={kind} onChange={e=>setKind(e.target.value)} className={inp}><option value="estudo">Estudo</option><option value="trabalho">Trabalho</option><option value="pessoal">Atividade pessoal</option></select></F>
    <F l="Atividade"><input value={activity} onChange={e=>setActivity(e.target.value)} placeholder="O que vai fazer" className={inp}/></F>
    <F l="Objetivo da sessão"><input value={goal} onChange={e=>setGoal(e.target.value)} placeholder="Ex.: terminar o capítulo 3" className={inp}/></F>
    <F l="Modo"><select value={preset} onChange={e=>setPreset(e.target.value)} className={inp}>{Object.entries(PRE).map(([k,v])=><option key={k} value={k}>{v[1]}</option>)}</select></F>
    {preset==='custom'&&<><F l="Foco (min)"><input type="number" min="1" value={cf} onChange={e=>setCf(Number(e.target.value))} className={inp}/></F><F l="Descanso (min)"><input type="number" min="1" value={cr} onChange={e=>setCr(Number(e.target.value))} className={inp}/></F></>}
    <F l="Meta (opcional)"><select value={goalId} onChange={e=>setGoalId(e.target.value)} className={inp}><option value="">Nenhuma</option>{goals.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></F>
    <F l="Matéria (opcional)"><select value={subjectId} onChange={e=>setSubjectId(e.target.value)} className={inp}><option value="">Nenhuma</option>{subjects.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></F>
    {err&&<p role="alert" className="text-sm text-red-400 sm:col-span-2 xl:col-span-4">{err}</p>}
    <button disabled={busy} onClick={start} className="rounded-lg bg-accent py-3 text-sm font-semibold text-bg disabled:opacity-50 sm:col-span-2 xl:col-span-4">{busy?'Iniciando…':'Iniciar sessão'}</button></div>
}
