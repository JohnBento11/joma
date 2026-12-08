import {analyzeTicketFull,riskRank,operationalDate} from '@/lib/intelligence'
import {createClient} from '@/lib/supabase/server'
import TicketCard,{inp,F} from '@/components/ticket-card'
import Erro from '@/components/erro'
import {createTicket} from '@/lib/ticket-actions'
import {type Ticket,STATUS,PRIO,PRIO_RANK,CLOSED,todayStr,loadTeam,SELECT,loadTicketRows} from '@/lib/tickets'
export default async function Chamados({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
  const sp=await searchParams
  const sb=await createClient();const {data:{user}}=await sb.auth.getUser()
  await sb.rpc('run_automations')
  const {data,error}=await loadTicketRows(sb,SELECT,!sp.ticket&&(!sp.status||sp.status==='abertos'))
  const all=(data??[]) as unknown as Ticket[]
  const {people,names}=await loadTeam(sb)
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
  return <div className="space-y-5">
    <header><p className="text-xs font-semibold uppercase tracking-wider text-accent">Operação corporativa</p><h1 className="text-2xl font-semibold tracking-tight">Chamados</h1><p className="mt-1 text-sm text-muted">Priorize pelo risco real, não apenas pelo vencimento registrado.</p></header>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[{label:'Abertos',n:active.length,key:''},{label:'Requerem ação',n:count('critical'),key:'critical'},{label:'Acompanhar',n:count('warning'),key:'warning'},{label:'Prazo não confirmado',n:active.filter(t=>!analysis.get(t.id)!.needDate&&analysis.get(t.id)!.level==='ok').length,key:'info'}].map(k=><a key={k.key} href={`/corp/chamados?risk=${k.key}`} aria-current={risk===k.key?'true':undefined} className={`joma-metric joma-metric-${k.key||'all'} ${risk===k.key?'joma-selected':''}`}><span className="text-xs font-medium">{k.label}</span><strong className="block text-2xl tabular-nums">{k.n}</strong></a>)}</div>
    {error&&<p role="alert" className="joma-insight joma-insight-critical text-sm">Não foi possível carregar os chamados. Atualize a página antes de confiar na análise.</p>}
    <Erro msg={sp.erro}/>
    <details className="rounded-xl border border-line bg-surface"><summary className="cursor-pointer p-4 text-sm font-medium">Novo chamado</summary>
      <form action={createTicket} className="grid gap-3 border-t border-line p-4 sm:grid-cols-2 xl:grid-cols-4">
        <F l="Título *"><input name="title" required className={inp}/></F><F l="Colaborador solicitante"><input name="requester_name" className={inp}/></F>
        <F l="Departamento"><input name="department" className={inp}/></F><F l="Equipamento"><input name="equipment" className={inp}/></F>
        <F l="Categoria"><input name="category" className={inp}/></F>
        <F l="Responsável"><select name="assignee_id" defaultValue={user!.id} className={inp}>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></F>
        <F l="Prioridade"><select name="priority" defaultValue="media" className={inp}>{Object.entries(PRIO).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>
        <F l="Prazo de atendimento"><input type="date" name="due_date" className={inp}/></F>
        <F l="Data necessária (opcional)"><input type="date" name="scheduled_date" className={inp}/></F>
        <F l="Tempo estimado (min)"><input type="number" min="0" name="est_minutes" className={inp}/></F>
        <F l="Atenção especial (aparece na listagem)"><input name="attention" className={inp}/></F>
        <F l="Impacto no colaborador"><input name="impact" className={inp}/></F><F l="Dependências"><input name="dependencies" className={inp}/></F>
        <F l="Próxima ação"><input name="next_action" className={inp}/></F>
        <div className="sm:col-span-2 xl:col-span-3"><F l="Descrição"><textarea name="description" rows={2} className={inp}/></F></div>
        <button className="rounded-lg bg-accent py-2 text-sm font-semibold text-bg xl:col-span-1 xl:self-end">Criar chamado</button></form></details>
    <form className="flex flex-wrap items-end gap-2">
      <F l="Pesquisar"><input name="q" defaultValue={sp.q??''} placeholder="título, solicitante, nº…" className={inp}/></F>
      <F l="Status"><select name="status" defaultValue={st} className={inp}><option value="abertos">Abertos</option><option value="todos">Todos</option>{Object.entries(STATUS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>
      <F l="Prioridade"><select name="prio" defaultValue={pr} className={inp}><option value="">Todas</option>{Object.entries(PRIO).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>
      <F l="Responsável"><select name="resp" defaultValue={rs} className={inp}><option value="">Todos</option><option value="me">Eu</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></F>
      <F l="Inteligência"><select name="risk" defaultValue={risk} className={inp}><option value="">Todos</option><option value="critical">Requer ação</option><option value="warning">Acompanhar</option><option value="info">Prazo não confirmado</option><option value="ok">Sem alerta identificado</option></select></F>
      <F l="Ordenar por"><select name="ord" defaultValue={ord} className={inp}><option value="risco">Risco operacional</option><option value="prazo">Prazo registrado</option><option value="prioridade">Prioridade</option><option value="abertura">Abertura</option><option value="responsavel">Responsável</option><option value="status">Status</option></select></F>
      <button className="rounded-lg border border-line px-4 py-2 text-sm">Filtrar</button></form>
    <p className="text-sm text-muted">{list.length} chamado(s){sp.ticket&&<> · <a href="/corp/chamados" className="text-accent underline">Ver todos</a></>}</p>
    {list.length===0&&<p className="rounded-xl border border-line bg-surface p-6 text-sm text-muted">Nenhum chamado com esses filtros. Abra um em “Novo chamado”.</p>}
    <div className="grid gap-3 2xl:grid-cols-2">{list.map(t=><TicketCard key={t.id} t={t} analysis={analysis.get(t.id)} today={today} names={names} people={people}/>)}</div></div>
}
