import {notFound} from 'next/navigation'
import {Check} from 'lucide-react'
import {createClient} from '@/lib/supabase/server'
import Erro from '@/components/erro'
import Link from 'next/link'
import {CLOSED,PRIO,PRIO_COLOR,loadTicketRows,type Ticket} from '@/lib/tickets'
import {ANALYSIS_SELECT,analyzeTicketQueue,riskRank,riskKey,operationalDate,type TicketLike} from '@/lib/intelligence'
import AttentionCenter from '@/components/attention-center'
import {buildAttentionItems} from '@/lib/attention'
import {addTask,toggleTask} from '@/app/actions'
type T={id:string;title:string;due_date:string|null;status:string}
export default async function Overview({params,searchParams}:{params:Promise<{env:string}>;searchParams:Promise<Record<string,string|undefined>>}){
  const {env}=await params
  const sp=await searchParams
  if(env!=='corp'&&env!=='pessoal')notFound()
  const sb=await createClient();const {data:{session}}=await sb.auth.getSession();const user=session!.user
  // As 3 consultas rodam ao mesmo tempo (antes eram 4 idas ao banco, uma depois da outra).
  const [{data:prof},{data},{data:ticketRows,error:ticketError}]=await Promise.all([
    sb.from('profiles').select('display_name').eq('id',user.id).single(),
    sb.from('tasks').select('id,title,due_date,status').eq('scope',env).order('due_date',{ascending:true,nullsFirst:false}).limit(300),
    env==='corp'?loadTicketRows(sb,ANALYSIS_SELECT,true):Promise.resolve({data:[] as unknown[],error:null})
  ])
  const all:T[]=data??[]
  const tickets=(ticketRows??[]) as unknown as (TicketLike & Pick<Ticket,'id'|'number'|'priority'|'workspace_id'|'department'|'requester_name'>)[]
  const active=tickets.filter(t=>!CLOSED.includes(t.status))
  const tz='America/Sao_Paulo',now=new Date()
  const today=now.toLocaleDateString('en-CA',{timeZone:tz})
  const queue=analyzeTicketQueue(active,today)
  const analyzed=active.map(t=>({t,a:queue.get(t.id)!})).sort((x,y)=>riskRank(x.a)-riskRank(y.a)||(operationalDate(x.t,x.a)??'9999').localeCompare(operationalDate(y.t,y.a)??'9999'))
  const attentionItems=buildAttentionItems(analyzed)
  const critical=analyzed.filter(x=>x.a.level==='critical')
  const warning=analyzed.filter(x=>x.a.level==='warning')
  const unknown=analyzed.filter(x=>riskKey(x.a)==='info')
  const alerts=analyzed.filter(x=>x.a.level!=='ok').slice(0,3)
  const h=Number(now.toLocaleString('en-US',{hour:'numeric',hour12:false,timeZone:tz}))%24
  const name=prof?.display_name||user.email!.split('@')[0]
  const open=all.filter(t=>t.status==='aberta'),done=all.filter(t=>t.status==='concluida')
  const hoje=open.filter(t=>t.due_date&&t.due_date<=today),outras=open.filter(t=>!hoje.includes(t))
  const late=open.filter(t=>t.due_date&&t.due_date<today).length
  const Row=({t}:{t:T})=><li><form action={toggleTask.bind(null,env,t.id,t.status!=='concluida')} className="flex items-center gap-3 rounded-lg px-3 py-3 hover:bg-surface2 md:py-2">
    <button aria-label={t.status==='concluida'?'Reabrir':'Concluir'} className={`grid size-6 shrink-0 md:size-5 place-items-center rounded-full border transition ${t.status==='concluida'?'border-accent bg-accent text-bg':'border-muted'}`}>{t.status==='concluida'&&<Check size={12}/>}</button>
    <span className={`flex-1 text-sm ${t.status==='concluida'?'text-muted line-through':''}`}>{t.title}</span>
    {t.due_date&&<span className={`text-xs ${t.due_date<today&&t.status==='aberta'?'text-red-400':'text-muted'}`}>{t.due_date.split('-').reverse().slice(0,2).join('/')}</span>}</form></li>
  const Sec=({title,items,empty}:{title:string;items:T[];empty:string})=><section className="rounded-xl border border-line bg-surface p-4"><h2 className="mb-2 px-3 text-sm font-semibold">{title}</h2>{items.length?<ul>{items.map(t=><Row key={t.id} t={t}/>)}</ul>:<p className="px-3 py-2 text-sm text-muted">{empty}</p>}</section>
  const K=({n,l,warn}:{n:number;l:string;warn?:boolean})=><div className="rounded-xl border border-line bg-surface p-4"><p className={`text-3xl font-semibold ${warn&&n?'text-red-400':''}`}>{n}</p><p className="text-sm text-muted">{l}</p></div>
  return <div className="space-y-6">
    <header><h1 className="text-2xl font-semibold tracking-tight">{h<12?'Bom dia':h<18?'Boa tarde':'Boa noite'}, {name}</h1>
      <p className="text-sm text-muted">{now.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',timeZone:tz})} · {env==='corp'?'Corporativo':'Pessoal'}</p></header>
    <Erro msg={sp.erro}/>

    {env==='corp'&&<>{ticketError?<p role="alert" className="rounded-xl border border-red-300 p-4 text-sm">Não foi possível consultar os chamados. Nenhum diagnóstico parcial será exibido.</p>:<AttentionCenter items={attentionItems}/>}<details className="rounded-xl border border-line bg-surface p-4"><summary className="cursor-pointer text-sm font-semibold">Ferramentas complementares de organização</summary><p className="mt-2 text-sm text-muted">Tarefas e indicadores são auxiliares; a prioridade do JOMA é direcionar sua atenção aos riscos identificados.</p></details></>}
    <section className={env==='corp'?'space-y-4 rounded-xl border border-line bg-surface2/30 p-3 sm:p-4':'space-y-4'} aria-label="Organização complementar">
    <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4"><K n={open.length} l="Tarefas abertas"/><K n={hoje.length} l="Para hoje ou atrasadas"/><K n={late} l="Atrasadas" warn/><K n={done.length} l="Concluídas"/></div>
    <form action={addTask.bind(null,env)} className="flex flex-wrap gap-2">
      <input name="title" required placeholder="Nova tarefa" className="min-w-48 flex-1 rounded-lg border border-line bg-surface px-3 py-2.5 text-sm outline-none focus:border-muted"/>
      <input name="due" type="date" aria-label="Prazo" className="rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-muted"/>
      <button className="rounded-lg bg-accent px-5 text-sm font-semibold text-bg transition active:scale-[.97]">Adicionar</button></form>
    <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
      <Sec title="Hoje" items={hoje} empty="Nada vence hoje. Adicione uma tarefa com prazo."/>
      <Sec title="Demais abertas" items={outras} empty="Sem outras tarefas abertas."/>
      <Sec title="Concluídas" items={done.slice(0,8)} empty="Nenhuma tarefa concluída ainda."/></div></section></div>
}
