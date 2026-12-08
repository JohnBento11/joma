import {analyzeTicketFull,operationalDate,riskRank} from '@/lib/intelligence'
import {createClient} from '@/lib/supabase/server'
import Erro from '@/components/erro'
import TicketCard from '@/components/ticket-card'
import {type Ticket,CLOSED,PRIO_RANK,todayStr,addDays,loadTeam,LIST_SELECT,loadTicketRows} from '@/lib/tickets'
export default async function Prazos({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
  const sp=await searchParams
  const sb=await createClient()
  await sb.rpc('run_automations')
  const {data,error}=await loadTicketRows(sb,LIST_SELECT,true)
  const {people,names}=await loadTeam(sb);const today=todayStr(),tom=addDays(today,1),w=addDays(today,7)
  const open=((data??[]) as unknown as Ticket[]).filter(t=>!CLOSED.includes(t.status))
  const analysis=new Map(open.map(t=>[t.id,analyzeTicketFull(t,today)]))
  const date=(t:Ticket)=>operationalDate(t,analysis.get(t.id)!)
  open.sort((a,b)=>riskRank(analysis.get(a.id)!)-riskRank(analysis.get(b.id)!)||(date(a)??'9999').localeCompare(date(b)??'9999')||PRIO_RANK[a.priority]-PRIO_RANK[b.priority])
  const groups:[string,Ticket[]][]=[
    ['Vencidos',open.filter(t=>date(t)&&date(t)!<today)],['Vencem hoje',open.filter(t=>date(t)===today)],['Vencem amanhã',open.filter(t=>date(t)===tom)],
    ['Próximos sete dias',open.filter(t=>date(t)&&date(t)!>tom&&date(t)!<=w)],['Depois disso',open.filter(t=>date(t)&&date(t)!>w)],['Sem prazo definido',open.filter(t=>!date(t))]]
  const size=24,total=open.length,pages=Math.max(1,Math.ceil(total/size)),page=Math.min(pages,Math.max(1,Number.parseInt(sp.page??'1',10)||1))
  const shown=new Set(groups.flatMap(([,items])=>items).slice((page-1)*size,page*size).map(t=>t.id))
  return <div className="space-y-6"><h1 className="text-2xl font-semibold tracking-tight">Prazos</h1><p className="text-sm text-muted">Agrupado pela data mais próxima: necessidade identificada no texto ou prazo de atendimento.</p><Erro msg={sp.erro}/>{error&&<p role="alert" className="joma-insight joma-insight-critical">Não foi possível consultar os chamados.</p>}
    {groups.map(([title,allItems])=>{const items=allItems.filter(t=>shown.has(t.id));return items.length?<section key={title}><h2 className="mb-2 text-sm font-semibold">{title} <span className="font-normal text-muted">({allItems.length})</span></h2>
      {items.length?<div className="grid gap-3 2xl:grid-cols-2">{items.map(t=><TicketCard key={t.id} t={{...t,comments:[],description:null}} analysis={analysis.get(t.id)} today={today} names={names} people={people}/>)}</div>:<p className="text-sm text-muted">Nada aqui.</p>}</section>:null})}{pages>1&&<nav className="flex justify-between text-sm">{page>1?<a href={`?page=${page-1}`}>← Anterior</a>:<span/>}<span>Página {page} de {pages}</span>{page<pages?<a href={`?page=${page+1}`}>Próxima →</a>:<span/>}</nav>}{!total&&<p className="text-sm text-muted">Nenhum chamado aberto.</p>}</div>
}
