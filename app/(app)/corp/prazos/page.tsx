import {createClient} from '@/lib/supabase/server'
import Erro from '@/components/erro'
import TicketCard from '@/components/ticket-card'
import {type Ticket,CLOSED,PRIO_RANK,todayStr,addDays,loadTeam,SELECT} from '@/lib/tickets'
export default async function Prazos({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
  const sp=await searchParams
  const sb=await createClient()
  await sb.rpc('run_automations')
  const {data}=await sb.from('tickets').select(SELECT).limit(500)
  const open=((data??[]) as unknown as Ticket[]).filter(t=>!CLOSED.includes(t.status))
    .sort((a,b)=>(a.due_date??'9999').localeCompare(b.due_date??'9999')||PRIO_RANK[a.priority]-PRIO_RANK[b.priority])
  const {people,names}=await loadTeam(sb);const today=todayStr(),tom=addDays(today,1),w=addDays(today,7)
  const groups:[string,Ticket[]][]=[
    ['Vencidos',open.filter(t=>t.due_date&&t.due_date<today)],['Vencem hoje',open.filter(t=>t.due_date===today)],['Vencem amanhã',open.filter(t=>t.due_date===tom)],
    ['Próximos sete dias',open.filter(t=>t.due_date&&t.due_date>tom&&t.due_date<=w)],['Depois disso',open.filter(t=>t.due_date&&t.due_date>w)],['Sem prazo definido',open.filter(t=>!t.due_date)]]
  return <div className="space-y-6"><h1 className="text-2xl font-semibold tracking-tight">Prazos</h1><Erro msg={sp.erro}/>
    {groups.map(([title,items])=><section key={title}><h2 className="mb-2 text-sm font-semibold">{title} <span className="font-normal text-muted">({items.length})</span></h2>
      {items.length?<div className="grid gap-3 2xl:grid-cols-2">{items.map(t=><TicketCard key={t.id} t={t} today={today} names={names} people={people}/>)}</div>:<p className="text-sm text-muted">Nada aqui.</p>}</section>)}</div>
}
