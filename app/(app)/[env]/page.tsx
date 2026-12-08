import {notFound} from 'next/navigation'
import {Check} from 'lucide-react'
import {createClient} from '@/lib/supabase/server'
import Erro from '@/components/erro'
import Link from 'next/link'
import {CLOSED,PRIO,PRIO_COLOR,loadTicketRows,type Ticket} from '@/lib/tickets'
import {ANALYSIS_SELECT,analyzeTicketQueue,riskRank,operationalDate,type TicketLike} from '@/lib/intelligence'
import {IntelligenceSummary} from '@/components/ticket-intelligence'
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
  const critical=analyzed.filter(x=>x.a.level==='critical')
  const warning=analyzed.filter(x=>x.a.level==='warning')
  const unknown=analyzed.filter(x=>x.a.level==='ok'&&!x.a.needDate)
  const alerts=analyzed.filter(x=>x.a.level!=='ok').slice(0,5)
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

    {env==='corp'&&<section className="joma-brief space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-accent">Inteligência JOMA · Radar operacional</p><h2 className="mt-1 text-xl font-semibold">O que merece sua atenção</h2><p className="mt-1 text-sm text-muted">Análise de riscos, atualizações e possíveis relações na fila.</p></div><Link href="/corp/chamados" className="joma-link text-sm font-semibold text-accent">Ver todos os chamados →</Link></div>
      {ticketError?<p role="alert" className="joma-insight joma-insight-critical text-sm">Não foi possível consultar os chamados. Atualize a página para obter uma análise confiável.</p>:<>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[{n:active.length,l:'Abertos',risk:''},{n:critical.length,l:'Requerem ação',risk:'critical'},{n:warning.length,l:'Acompanhar',risk:'warning'},{n:unknown.length,l:'Prazo não confirmado',risk:'info'}].map(k=><Link key={k.risk} href={`/corp/chamados?risk=${k.risk}`} className={`joma-metric joma-metric-${k.risk||'all'}`}><span className="text-xs font-medium">{k.l}</span><strong className="block text-3xl tabular-nums">{k.n}</strong></Link>)}</div>
      {alerts.length?<ul className="grid gap-3 xl:grid-cols-2">{alerts.map(({t,a})=><li key={t.id} className="rounded-xl border border-line bg-surface p-3">
        <Link href={`/corp/chamados?ticket=${encodeURIComponent(t.id)}#chamado-${t.id}`} className="joma-link mb-2 flex flex-wrap items-center gap-2 text-sm font-semibold"><span className="text-xs font-normal text-muted">#{t.number}</span><span>{t.title}</span><span className={`rounded-md px-2 py-0.5 text-[11px] ${PRIO_COLOR[t.priority]??''}`}>{PRIO[t.priority]??t.priority}</span><span className="ml-auto text-xs text-accent">Ver →</span></Link>
        <IntelligenceSummary analysis={a} compact/>
      </li>)}</ul>:<p className="rounded-lg bg-surface2 p-3 text-sm text-muted">Nenhum alerta de risco identificado nos chamados carregados. {unknown.length>0?'Há chamados sem data de necessidade confirmada.':'Acompanhe novas atualizações.'}</p>}
      {critical.length+warning.length>5&&<Link href="/corp/chamados?ord=risco" className="text-sm font-semibold text-accent">Ver mais {critical.length+warning.length-5} chamado(s) que precisam de atenção →</Link>}
      </>}
    </section>}
    <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4"><K n={open.length} l="Tarefas abertas"/><K n={hoje.length} l="Para hoje ou atrasadas"/><K n={late} l="Atrasadas" warn/><K n={done.length} l="Concluídas"/></div>
    <form action={addTask.bind(null,env)} className="flex flex-wrap gap-2">
      <input name="title" required placeholder="Nova tarefa" className="min-w-48 flex-1 rounded-lg border border-line bg-surface px-3 py-2.5 text-sm outline-none focus:border-muted"/>
      <input name="due" type="date" aria-label="Prazo" className="rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-muted"/>
      <button className="rounded-lg bg-accent px-5 text-sm font-semibold text-bg transition active:scale-[.97]">Adicionar</button></form>
    <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
      <Sec title="Hoje" items={hoje} empty="Nada vence hoje. Adicione uma tarefa com prazo."/>
      <Sec title="Demais abertas" items={outras} empty="Sem outras tarefas abertas."/>
      <Sec title="Concluídas" items={done.slice(0,8)} empty="Nenhuma tarefa concluída ainda."/></div></div>
}
