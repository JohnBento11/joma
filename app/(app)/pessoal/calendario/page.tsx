import Link from 'next/link'
import {createClient} from '@/lib/supabase/server'
import Erro from '@/components/erro'
import DeleteButton from '@/components/delete-button'
import {inp,F} from '@/components/form-fields'
import {createEvent,deleteEvent,deletePersonalTask,deleteGoal} from '@/lib/plan-actions'
import {todayStr,addDays,fmt} from '@/lib/tickets'
import {dayOf,hhmm,dow,shiftMonth} from '@/lib/dates'
type Ev={id:string;title:string;kind:string;starts_at:string;ends_at:string;notes:string|null}
type It={key:string;day:string;time:string|null;title:string;type:'evento'|'tarefa'|'meta';id?:string;conflict?:boolean}
const KIND:Record<string,string>={compromisso:'Compromisso',estudo:'Sessão de estudo',evento:'Evento pessoal'}
const COL={evento:'bg-sky-500/15 text-sky-200',tarefa:'bg-zinc-500/20 text-zinc-200',meta:'bg-amber-500/15 text-amber-200'}
export default async function Cal({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
  const sp=await searchParams;const today=todayStr()
  const v=['dia','semana','mes'].includes(sp.v??'')?sp.v!:'semana'
  const d=/^\d{4}-\d{2}-\d{2}$/.test(sp.d??'')?sp.d!:today
  let from=d,to=d
  if(v==='semana'){from=addDays(d,-((dow(d)+6)%7));to=addDays(from,6)}
  if(v==='mes'){const f=d.slice(0,7)+'-01';from=addDays(f,-((dow(f)+6)%7));to=addDays(from,41)}
  const sb=await createClient()
  const {data:e}=await sb.from('events').select('id,title,kind,starts_at,ends_at,notes').gte('starts_at',`${from}T00:00:00-03:00`).lt('starts_at',`${addDays(to,1)}T00:00:00-03:00`).order('starts_at')
  const {data:t}=await sb.from('tasks').select('id,title,due_date').eq('scope','pessoal').eq('status','aberta').gte('due_date',from).lte('due_date',to)
  const {data:g}=await sb.from('goals').select('id,name,due_date').eq('status','ativa').gte('due_date',from).lte('due_date',to)
  const evs=(e??[]) as unknown as Ev[]
  const clash=(x:Ev)=>evs.some(o=>o.id!==x.id&&dayOf(o.starts_at)===dayOf(x.starts_at)&&Date.parse(o.starts_at)<Date.parse(x.ends_at)&&Date.parse(x.starts_at)<Date.parse(o.ends_at))
  const items:It[]=[
    ...evs.map(x=>({key:'e'+x.id,id:x.id,day:dayOf(x.starts_at),time:`${hhmm(x.starts_at)}–${hhmm(x.ends_at)}`,title:x.title,type:'evento' as const,conflict:clash(x)})),
    ...((t??[]) as unknown as {id:string;title:string;due_date:string}[]).map(x=>({key:'t'+x.id,day:x.due_date,time:null,title:x.title,type:'tarefa' as const})),
    ...((g??[]) as unknown as {id:string;name:string;due_date:string}[]).map(x=>({key:'g'+x.id,day:x.due_date,time:null,title:'Meta: '+x.name,type:'meta' as const}))]
  const on=(day:string)=>items.filter(i=>i.day===day).sort((a,b)=>(a.time??'00').localeCompare(b.time??'00'))
  const href=(vv:string,dd:string)=>`/pessoal/calendario?v=${vv}&d=${dd}`
  const step=v==='dia'?[addDays(d,-1),addDays(d,1)]:v==='semana'?[addDays(d,-7),addDays(d,7)]:[shiftMonth(d,-1),shiftMonth(d,1)]
  const label=v==='dia'?new Date(d+'T12:00:00Z').toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}):v==='semana'?`${fmt(from)} a ${fmt(to)}`:new Date(d+'T12:00:00Z').toLocaleDateString('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'})
  const Row=({i}:{i:It})=><div className={`flex items-start gap-2 rounded-md px-2 py-1 text-xs ${COL[i.type]}`}><span className="min-w-0 flex-1">{i.time&&<b className="mr-1 font-semibold">{i.time}</b>}{i.title}{i.conflict&&<span className="ml-1 rounded bg-red-500/25 px-1 text-red-200">conflito</span>}</span>
    {i.type==='evento'&&i.id&&<DeleteButton id={i.id} label="compromisso" action={deleteEvent} className="border-0 px-1 py-0 text-[10px]"/>}{i.type==='tarefa'&&i.id&&<DeleteButton id={i.id} label="tarefa pessoal" action={deletePersonalTask} className="border-0 px-1 py-0 text-[10px]"/>}{i.type==='meta'&&i.id&&<DeleteButton id={i.id} label="meta" action={deleteGoal} className="border-0 px-1 py-0 text-[10px]"/>}</div>
  const wd=['seg','ter','qua','qui','sex','sáb','dom']
  return <div className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-semibold capitalize tracking-tight">{label}</h1>
    <div className="flex flex-wrap items-center gap-2"><div className="flex gap-1 rounded-lg border border-line p-1">{(['dia','semana','mes'] as const).map(k=><Link key={k} href={href(k,d)} className={`rounded-md px-3 py-1.5 text-sm ${v===k?'bg-accent text-bg':'text-muted'}`}>{k==='mes'?'Mês':k==='dia'?'Dia':'Semana'}</Link>)}</div>
      <Link href={href(v,step[0])} className="rounded-lg border border-line px-3 py-1.5 text-sm" aria-label="Anterior">←</Link><Link href={href(v,today)} className="rounded-lg border border-line px-3 py-1.5 text-sm">Hoje</Link><Link href={href(v,step[1])} className="rounded-lg border border-line px-3 py-1.5 text-sm" aria-label="Próximo">→</Link></div></div>
    <Erro msg={sp.erro}/>
    <details className="rounded-xl border border-line bg-surface"><summary className="cursor-pointer p-4 text-sm font-medium">Novo compromisso</summary>
      <form action={createEvent} className="grid gap-3 border-t border-line p-4 sm:grid-cols-2 xl:grid-cols-4">
        <F l="Título *"><input name="title" required className={inp}/></F>
        <F l="Tipo"><select name="kind" className={inp}>{Object.entries(KIND).map(([k,x])=><option key={k} value={k}>{x}</option>)}</select></F>
        <F l="Início *"><input type="datetime-local" name="starts" required defaultValue={`${d}T09:00`} className={inp}/></F><F l="Fim *"><input type="datetime-local" name="ends" required defaultValue={`${d}T10:00`} className={inp}/></F>
        <div className="sm:col-span-2 xl:col-span-3"><F l="Observações"><input name="notes" className={inp}/></F></div>
        <button className="rounded-lg bg-accent py-2 text-sm font-semibold text-bg xl:self-end">Salvar</button></form></details>
    {v==='dia'&&<div className="space-y-1 rounded-xl border border-line bg-surface p-3">
      {on(d).filter(i=>!i.time).map(i=><Row key={i.key} i={i}/>)}
      {Array.from({length:18},(_,k)=>k+6).map(h=>{const here=on(d).filter(i=>i.time&&Math.min(23,Math.max(6,Number(i.time.slice(0,2))))===h)
        return <div key={h} className="flex gap-3 border-t border-line py-1.5"><span className="w-12 shrink-0 text-xs text-muted">{String(h).padStart(2,'0')}:00</span><div className="min-w-0 flex-1 space-y-1">{here.map(i=><Row key={i.key} i={i}/>)}</div></div>})}</div>}
    {v==='semana'&&<div className="grid gap-3 lg:grid-cols-7">{Array.from({length:7},(_,k)=>addDays(from,k)).map((day,k)=><div key={day} className={`min-h-32 rounded-xl border bg-surface p-2 ${day===today?'border-muted':'border-line'}`}>
      <Link href={href('dia',day)} className="mb-2 block text-xs text-muted hover:text-text">{wd[k]} {day.slice(8)}</Link><div className="space-y-1">{on(day).map(i=><Row key={i.key} i={i}/>)}</div></div>)}</div>}
    {v==='mes'&&<div><div className="mb-1 grid grid-cols-7 gap-1 text-center text-xs text-muted">{wd.map(x=><span key={x}>{x}</span>)}</div>
      <div className="grid grid-cols-7 gap-1">{Array.from({length:42},(_,k)=>addDays(from,k)).map(day=>{const its=on(day),inM=day.slice(0,7)===d.slice(0,7)
        return <Link key={day} href={href('dia',day)} className={`min-h-16 rounded-lg border p-1 md:min-h-24 ${day===today?'border-muted':'border-line'} ${inM?'bg-surface':'opacity-40'}`}><span className="text-xs text-muted">{day.slice(8)}</span>
          <div className="mt-1 hidden space-y-0.5 md:block">{its.slice(0,3).map(i=><div key={i.key} className={`truncate rounded px-1 text-[11px] ${COL[i.type]}`}>{i.title}</div>)}{its.length>3&&<div className="text-[11px] text-muted">+{its.length-3}</div>}</div>
          {its.length>0&&<span className="mt-1 inline-block rounded bg-surface2 px-1.5 text-[11px] md:hidden">{its.length}</span>}</Link>})}</div></div>}</div>
}
