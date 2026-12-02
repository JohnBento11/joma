import {Check} from 'lucide-react'
import {createClient} from '@/lib/supabase/server'
import Erro from '@/components/erro'
import Cols from '@/components/cols'
import {inp,F} from '@/components/ticket-card'
import {createGoal,addStep,toggleStep,setGoalStatus,deleteGoal} from '@/lib/plan-actions'
import {todayStr,addDays,fmt} from '@/lib/tickets'
import {dayOf,shiftMonth,fmtHours} from '@/lib/dates'
type Step={id:string;text:string;done:boolean;position:number}
type G={id:string;name:string;description:string|null;category:string;due_date:string|null;status:string;steps:Step[]}
const CAT:Record<string,string>={trabalho:'Trabalho',estudos:'Estudos',pessoal:'Vida pessoal'}
export default async function Metas({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
  const sp=await searchParams;const per=['semana','mes','ano'].includes(sp.per??'')?sp.per!:'semana';const today=todayStr()
  const start=per==='semana'?addDays(today,-6):per==='mes'?addDays(today,-29):shiftMonth(today,-11)
  const sb=await createClient()
  const {data:gd}=await sb.from('goals').select('id,name,description,category,due_date,status,steps:goal_steps(id,text,done,position)').order('created_at',{ascending:false})
  const {data:fs}=await sb.from('focus_sessions').select('started_at,seconds,goal_id').gte('started_at',start+'T00:00:00-03:00')
  const {data:tk}=await sb.from('tasks').select('done_at').eq('scope','pessoal').eq('status','concluida').gte('done_at',start+'T00:00:00-03:00')
  const {data:hl}=await sb.from('habit_logs').select('day').gte('day',start)
  const goals=(gd??[]) as unknown as G[],ses=(fs??[]) as unknown as {started_at:string;seconds:number;goal_id:string|null}[]
  const tasksDone=((tk??[]) as unknown[]).length,checkins=((hl??[]) as unknown[]).length
  const total=ses.reduce((a,x)=>a+x.seconds,0)
  const rows=per==='ano'?Array.from({length:12},(_,i)=>{const m=shiftMonth(today,i-11).slice(0,7);return {l:m.slice(5)+'/'+m.slice(2,4),n:+(ses.filter(x=>dayOf(x.started_at).startsWith(m)).reduce((a,x)=>a+x.seconds,0)/3600).toFixed(2)}})
    :Array.from({length:per==='semana'?7:30},(_,i)=>{const d=addDays(today,i-(per==='semana'?6:29));return {l:fmt(d),n:+(ses.filter(x=>dayOf(x.started_at)===d).reduce((a,x)=>a+x.seconds,0)/3600).toFixed(2)}})
  const hoursOf=(id:string)=>ses.filter(x=>x.goal_id===id).reduce((a,x)=>a+x.seconds,0)
  const pct=(x:G)=>x.steps.length?Math.round(x.steps.filter(s=>s.done).length/x.steps.length*100):0
  const K=({n,l}:{n:string|number;l:string})=><div className="rounded-xl border border-line bg-surface p-4"><p className="text-3xl font-semibold">{n}</p><p className="text-sm text-muted">{l}</p></div>
  const tab=(k:string,l:string)=><a key={k} href={`?per=${k}`} className={`rounded-lg px-3 py-1.5 text-sm ${per===k?'bg-accent text-bg':'text-muted hover:text-text'}`}>{l}</a>
  const list=['ativa','concluida','cancelada'].flatMap(s=>goals.filter(x=>x.status===s))
  return <div className="space-y-6"><h1 className="text-2xl font-semibold tracking-tight">Metas e evolução</h1><Erro msg={sp.erro}/>
    <section className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-semibold">Minha evolução</h2><div className="flex gap-1 rounded-lg border border-line p-1">{tab('semana','Semana')}{tab('mes','Mês')}{tab('ano','Ano')}</div></div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-4"><K n={goals.filter(x=>x.status==='concluida').length} l="Metas concluídas"/><K n={goals.filter(x=>x.status==='ativa').length} l="Metas em andamento"/><K n={checkins} l="Check-ins de hábitos"/><K n={fmtHours(total)} l="Horas de concentração"/><K n={tasksDone} l="Tarefas concluídas"/></div>
      <Cols title="Horas de concentração por período" rows={rows} unit=" h"/></section>
    <details className="rounded-xl border border-line bg-surface"><summary className="cursor-pointer p-4 text-sm font-medium">Nova meta</summary>
      <form action={createGoal} className="grid gap-3 border-t border-line p-4 sm:grid-cols-2 xl:grid-cols-4">
        <F l="Nome *"><input name="name" required className={inp}/></F>
        <F l="Categoria"><select name="category" defaultValue="pessoal" className={inp}>{Object.entries(CAT).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>
        <F l="Prazo"><input type="date" name="due_date" className={inp}/></F><F l="Descrição"><input name="description" className={inp}/></F>
        <div className="sm:col-span-2 xl:col-span-4"><F l="Etapas (uma por linha)"><textarea name="steps" rows={3} className={inp}/></F></div>
        <button className="rounded-lg bg-accent py-2 text-sm font-semibold text-bg sm:col-span-2 xl:col-span-4">Criar meta</button></form></details>
    {goals.length===0&&<p className="rounded-xl border border-line bg-surface p-6 text-sm text-muted">Nenhuma meta ainda.</p>}
    <div className="grid gap-3 xl:grid-cols-2">{list.map(x=>{const p=pct(x),late=x.status==='ativa'&&!!x.due_date&&x.due_date<today
      return <details key={x.id} className={`rounded-xl border border-line bg-surface ${x.status!=='ativa'?'opacity-70':''}`}><summary className="cursor-pointer list-none p-4 [&::-webkit-details-marker]:hidden">
        <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{x.name}</span><span className="rounded-md bg-surface2 px-2 py-0.5 text-xs">{CAT[x.category]}</span>{x.status!=='ativa'&&<span className="rounded-md bg-surface2 px-2 py-0.5 text-xs">{x.status==='concluida'?'Concluída':'Cancelada'}</span>}{late&&<span className="rounded-md bg-red-500/15 px-2 py-0.5 text-xs text-red-300">Prazo vencido</span>}</div>
        <div className="mt-3 flex items-center gap-3"><div className="h-2 flex-1 rounded bg-surface2"><div className="h-2 rounded bg-accent" style={{width:p+'%'}}/></div><span className="text-xs text-muted">{p}%</span></div>
        <p className="mt-1 text-xs text-muted">{x.due_date?`Prazo ${fmt(x.due_date)} · `:''}{x.steps.filter(s=>s.done).length}/{x.steps.length} etapas{hoursOf(x.id)?` · ${fmtHours(hoursOf(x.id))} de foco`:''}</p></summary>
        <div className="space-y-3 border-t border-line p-4">{x.description&&<p className="text-sm text-muted">{x.description}</p>}
          <ul>{[...x.steps].sort((a,b)=>a.position-b.position).map(s=><li key={s.id}><form action={toggleStep.bind(null,s.id,!s.done)}><button className="flex w-full items-center gap-2 py-1.5 text-left text-sm"><span className={`grid size-5 shrink-0 place-items-center rounded border ${s.done?'border-accent bg-accent text-bg':'border-muted'}`}>{s.done&&<Check size={12}/>}</span><span className={s.done?'text-muted line-through':''}>{s.text}</span></button></form></li>)}</ul>
          <form action={addStep.bind(null,x.id)} className="flex gap-2"><input name="text" required placeholder="Nova etapa" className={inp}/><button className="rounded-lg border border-line px-3 text-sm">Adicionar</button></form>
          <div className="flex flex-wrap gap-2">{x.status==='ativa'?<><form action={setGoalStatus.bind(null,x.id,'concluida')}><button className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-bg">Concluir meta</button></form><form action={setGoalStatus.bind(null,x.id,'cancelada')}><button className="rounded-lg border border-line px-4 py-2 text-sm text-muted">Cancelar</button></form></>:<form action={setGoalStatus.bind(null,x.id,'ativa')}><button className="rounded-lg border border-line px-4 py-2 text-sm">Reativar</button></form>}</div>
          <details className="text-xs text-muted"><summary className="cursor-pointer">Excluir meta</summary><form action={deleteGoal.bind(null,x.id)} className="mt-2"><button className="rounded-lg border border-red-500/40 px-3 py-1.5 text-red-300">Confirmar exclusão</button></form></details></div></details>})}</div></div>
}
