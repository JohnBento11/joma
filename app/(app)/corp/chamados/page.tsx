import {analyzeTicketFull,riskRank,operationalDate} from '@/lib/intelligence'
import {createClient} from '@/lib/supabase/server'
import TicketCard from '@/components/ticket-card'
import {inp,F} from '@/components/form-fields'
import Erro from '@/components/erro'
import NewTicketForm from '@/components/new-ticket-form'
import Link from 'next/link'
import {type Ticket,STATUS,PRIO,PRIO_RANK,CLOSED,todayStr,loadTeam,LIST_SELECT,loadTicketRows} from '@/lib/tickets'
export default async function Chamados({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
  const sp=await searchParams
  const sb=await createClient();const {data:{user}}=await sb.auth.getUser()
  await sb.rpc('run_automations')
  const [{data,error},{people,names}]=await Promise.all([loadTicketRows(sb,LIST_SELECT,!sp.ticket&&(!sp.status||sp.status==='abertos')),loadTeam(sb)])
  const all=(data??[]) as unknown as Ticket[]
  const today=todayStr()
  const analysis=new Map(all.map(t=>[t.id,analyzeTicketFull(t,today)]))
  const active=all.filter(t=>!CLOSED.includes(t.status))
  const count=(level:string)=>active.filter(t=>analysis.get(t.id)?.level===level).length
  const risk=sp.risk??''
  const st=sp.status??(sp.ticket?'todos':'abertos'),pr=sp.prio??'',rs=sp.resp??'',ord=sp.ord??'risco',q=(sp.q??'').trim().toLowerCase()
  let list=all.filter(t=>st==='abertos'?!CLOSED.includes(t.status):st==='todos'?true:t.status===st)
  if(sp.ticket)list=list.filter(t=>t.id===sp.ticket)
  if(risk)list=list.filter(t=>!CLOSED.includes(t.status)&&(risk==='info'?!analysis.get(t.id)!.needDate&&analysis.get(t.id)!.level==='ok':risk==='ok'?analysis.get(t.id)!.level==='ok'&&!!analysis.get(t.id)!.needDate:analysis.get(t.id)!.level===risk))
  if(pr)list=list.filter(t=>t.priority===pr)
  if(rs)list=list.filter(t=>t.assignee_id===(rs==='me'?user!.id:rs))
  if(q)list=list.filter(t=>[t.title,t.requester_name,t.description,t.equipment,t.department,String(t.number)].some(v=>(v??'').toLowerCase().includes(q)))
  const cmp:Record<string,(a:Ticket,b:Ticket)=>number>={
    risco:(a,b)=>riskRank(analysis.get(a.id)!)-riskRank(analysis.get(b.id)!)||(operationalDate(a,analysis.get(a.id)!)??'9999').localeCompare(operationalDate(b,analysis.get(b.id)!)??'9999')||PRIO_RANK[a.priority]-PRIO_RANK[b.priority],
    prazo:(a,b)=>(a.due_date??'9999').localeCompare(b.due_date??'9999'),
    prioridade:(a,b)=>PRIO_RANK[a.priority]-PRIO_RANK[b.priority],
    abertura:(a,b)=>b.opened_at.localeCompare(a.opened_at),
    responsavel:(a,b)=>(names[a.assignee_id??'']??'zz').localeCompare(names[b.assignee_id??'']??'zz'),
    status:(a,b)=>a.status.localeCompare(b.status)}
  list.sort(cmp[ord]??cmp.risco)
  const group=(t:Ticket)=>CLOSED.includes(t.status)?'closed':analysis.get(t.id)!.level==='critical'?'critical':analysis.get(t.id)!.level==='warning'?'warning':!analysis.get(t.id)!.needDate?'info':'ok'
  const groups=[{key:'critical',title:'Requerem ação',desc:'Priorize os riscos e bloqueios identificados'},{key:'warning',title:'Acompanhar',desc:'Pendências que exigem atenção'},{key:'info',title:'Prazo não confirmado',desc:'Confira a necessidade real'},{key:'ok',title:'Em acompanhamento normal',desc:'Nenhum conflito identificado'},{key:'closed',title:'Encerrados',desc:'Resolvidos ou cancelados'}]
  if(ord==='risco')list.sort((a,b)=>groups.findIndex(g=>g.key===group(a))-groups.findIndex(g=>g.key===group(b)))
  const size=24, pages=Math.max(1,Math.ceil(list.length/size)), page=Math.min(pages,Math.max(1,Number.parseInt(sp.page??'1',10)||1)), visible=list.slice((page-1)*size,page*size)
  const href=(p:number)=>{const query=new URLSearchParams(Object.entries(sp).filter(([k,v])=>k!=='page'&&k!=='erro'&&k!=='novo'&&v!==undefined) as [string,string][]);query.set('page',String(p));return '/corp/chamados?'+query}
  return <div className="space-y-5">
    <header><p className="text-xs font-semibold uppercase tracking-wider text-accent">Operação corporativa</p><h1 className="text-2xl font-semibold tracking-tight">Chamados</h1><p className="mt-1 text-sm text-muted">Priorize pelo risco real, não apenas pelo vencimento registrado.</p></header>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[{label:'Abertos',n:active.length,key:''},{label:'Requerem ação',n:count('critical'),key:'critical'},{label:'Acompanhar',n:count('warning'),key:'warning'},{label:'Prazo não confirmado',n:active.filter(t=>!analysis.get(t.id)!.needDate&&analysis.get(t.id)!.level==='ok').length,key:'info'}].map(k=><a key={k.key} href={`/corp/chamados?risk=${k.key}`} aria-current={risk===k.key?'true':undefined} className={`joma-metric joma-metric-${k.key||'all'} ${risk===k.key?'joma-selected':''}`}><span className="text-xs font-medium">{k.label}</span><strong className="block text-2xl tabular-nums">{k.n}</strong></a>)}</div>
    {error&&<p role="alert" className="joma-insight joma-insight-critical text-sm">Não foi possível carregar os chamados. Atualize a página antes de confiar na análise.</p>}
    <Erro msg={sp.erro}/>
    <NewTicketForm key={sp.novo??"new"} people={people} userId={user!.id} today={today} initialTitle={sp.novo??''}/>
    <form className="flex flex-wrap items-end gap-2">
      <F l="Pesquisar"><input id="ticket-search" name="q" defaultValue={sp.q??''} placeholder="título, solicitante, nº…" className={inp}/></F>
      <details className="joma-subblock flex-1 min-w-64"><summary>Filtros avançados</summary><div className="flex flex-wrap items-end gap-2"><F l="Status"><select name="status" defaultValue={st} className={inp}><option value="abertos">Abertos</option><option value="todos">Todos</option>{Object.entries(STATUS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>
      <F l="Prioridade"><select name="prio" defaultValue={pr} className={inp}><option value="">Todas</option>{Object.entries(PRIO).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>
      <F l="Responsável"><select name="resp" defaultValue={rs} className={inp}><option value="">Todos</option><option value="me">Eu</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></F>
      <F l="Inteligência"><select name="risk" defaultValue={risk} className={inp}><option value="">Todos</option><option value="critical">Requer ação</option><option value="warning">Acompanhar</option><option value="info">Prazo não confirmado</option><option value="ok">Sem alerta identificado</option></select></F>
      <F l="Ordenar por"><select name="ord" defaultValue={ord} className={inp}><option value="risco">Risco operacional</option><option value="prazo">Prazo registrado</option><option value="prioridade">Prioridade</option><option value="abertura">Abertura</option><option value="responsavel">Responsável</option><option value="status">Status</option></select></F>
      </div></details><button className="rounded-lg border border-line px-4 py-2 text-sm">Filtrar</button></form>
    <p className="text-sm text-muted">{list.length} chamado(s){sp.ticket&&<> · <a href="/corp/chamados" className="text-accent underline">Ver todos</a></>}</p>
    {list.length===0&&<p className="rounded-xl border border-line bg-surface p-6 text-sm text-muted">Nenhum chamado com esses filtros. Abra um em “Novo chamado”.</p>}
    {ord==='risco'?groups.map(g=>{const items=visible.filter(t=>group(t)===g.key);return items.length?<section key={g.key} className={`joma-group joma-group-${g.key}`}><div className="joma-group-heading"><div><h2 className="font-semibold">{g.title} <span className="ml-1 text-xs text-muted">· {list.filter(t=>group(t)===g.key).length}</span></h2><p className="text-xs text-muted">{g.desc}</p></div></div><div className="grid gap-3 2xl:grid-cols-2">{items.map(t=><TicketCard key={t.id} t={{...t,comments:[],description:null}} analysis={analysis.get(t.id)} today={today} names={names} people={people}/>)}</div></section>:null}):<div className="grid gap-3 2xl:grid-cols-2">{visible.map(t=><TicketCard key={t.id} t={{...t,comments:[],description:null}} analysis={analysis.get(t.id)} today={today} names={names} people={people}/>)}</div>}
    {pages>1&&<nav aria-label="Paginação" className="flex items-center justify-between rounded-xl border border-line bg-surface p-3 text-sm">{page>1?<Link href={href(page-1)} className="text-accent">← Anterior</Link>:<span/>}<span className="text-muted">Página {page} de {pages} · {list.length} chamados</span>{page<pages?<Link href={href(page+1)} className="text-accent">Próxima →</Link>:<span/>}</nav>}
  </div>
}
