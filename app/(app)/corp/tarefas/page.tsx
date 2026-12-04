import {Check} from 'lucide-react'
import DeleteButton from '@/components/delete-button'
import {createClient} from '@/lib/supabase/server'
import Erro from '@/components/erro'
import {inp,F} from '@/components/ticket-card'
import {addCorpTask,toggleCorpTask,deleteCorpTask} from '@/lib/ticket-actions'
import {PRIO,PRIO_COLOR,fmt,todayStr,loadTeam} from '@/lib/tickets'
type K={id:string;title:string;due_date:string|null;status:string;priority:string;ticket_id:string|null;assignee_id:string|null}
export default async function Tarefas({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
  const sp=await searchParams
  const sb=await createClient();const {data:{user}}=await sb.auth.getUser()
  const {data}=await sb.from('tasks').select('id,title,due_date,status,priority,ticket_id,assignee_id').eq('scope','corp').order('due_date',{ascending:true,nullsFirst:false}).limit(500)
  const {data:tk}=await sb.from('tickets').select('id,number,title,status').limit(500)
  const tasks=(data??[]) as unknown as K[]
  const tickets=((tk??[]) as unknown as {id:string;number:number;title:string;status:string}[])
  const num:Record<string,number>=Object.fromEntries(tickets.map(t=>[t.id,t.number]))
  const {people,names}=await loadTeam(sb);const today=todayStr()
  const open=tasks.filter(t=>t.status==='aberta'),done=tasks.filter(t=>t.status==='concluida')
  const Row=({t}:{t:K})=><li><form action={toggleCorpTask.bind(null,t.id,t.status!=='concluida')} className="flex flex-wrap items-center gap-3 rounded-lg px-3 py-3 hover:bg-surface2 md:py-2">
    <button aria-label={t.status==='concluida'?'Reabrir':'Concluir'} className={`grid size-6 shrink-0 place-items-center rounded-full border md:size-5 ${t.status==='concluida'?'border-accent bg-accent text-bg':'border-muted'}`}>{t.status==='concluida'&&<Check size={12}/>}</button>
    <span className={`min-w-40 flex-1 text-sm ${t.status==='concluida'?'text-muted line-through':''}`}>{t.title}</span>
    <span className={`rounded-md px-2 py-0.5 text-xs ${PRIO_COLOR[t.priority]??''}`}>{PRIO[t.priority]??t.priority}</span>
    {t.ticket_id&&num[t.ticket_id]&&<span className="text-xs text-muted">Chamado #{num[t.ticket_id]}</span>}
    <span className="text-xs text-muted">{names[t.assignee_id??'']??''}</span>
    {t.due_date&&<span className={`text-xs ${t.due_date<today&&t.status==='aberta'?'text-red-400':'text-muted'}`}>{fmt(t.due_date)}</span>}</form><div className="flex justify-end px-3 pb-2"><DeleteButton id={t.id} label="tarefa" action={deleteCorpTask}/></div></li>
  const Sec=({title,items,empty}:{title:string;items:K[];empty:string})=><section className="rounded-xl border border-line bg-surface p-4"><h2 className="mb-2 px-3 text-sm font-semibold">{title} ({items.length})</h2>{items.length?<ul>{items.map(t=><Row key={t.id} t={t}/>)}</ul>:<p className="px-3 py-2 text-sm text-muted">{empty}</p>}</section>
  return <div className="space-y-5"><h1 className="text-2xl font-semibold tracking-tight">Tarefas</h1>
    <Erro msg={sp.erro}/>
    <form action={addCorpTask} className="grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 xl:grid-cols-6">
      <div className="xl:col-span-2"><F l="Tarefa *"><input name="title" required className={inp}/></F></div>
      <F l="Prazo"><input type="date" name="due_date" className={inp}/></F>
      <F l="Prioridade"><select name="priority" defaultValue="media" className={inp}>{Object.entries(PRIO).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>
      <F l="Chamado (opcional)"><select name="ticket_id" className={inp}><option value="">Independente</option>{tickets.filter(t=>t.status!=='resolvido'&&t.status!=='cancelado').map(t=><option key={t.id} value={t.id}>#{t.number} {t.title.slice(0,40)}</option>)}</select></F>
      <F l="Responsável"><select name="assignee_id" defaultValue={user!.id} className={inp}>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></F>
      <button className="rounded-lg bg-accent py-2 text-sm font-semibold text-bg sm:col-span-2 xl:col-span-6">Adicionar tarefa</button></form>
    <div className="grid gap-4 xl:grid-cols-2"><Sec title="Abertas" items={open} empty="Nenhuma tarefa aberta."/><Sec title="Concluídas" items={done.slice(0,15)} empty="Nenhuma concluída ainda."/></div></div>
}
