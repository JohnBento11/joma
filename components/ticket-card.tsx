import {Check} from 'lucide-react'
import DeleteButton from '@/components/delete-button'
import {deleteTicket} from '@/lib/ticket-actions'
import {updateTicket,addCheck,toggleCheck,addComment} from '@/lib/ticket-actions'
import {type Ticket,type Person,STATUS,PRIO,PRIO_COLOR,CLOSED,fmt,ago,daysTo,tz} from '@/lib/tickets'
export const inp='w-full rounded-lg border border-line bg-surface2 px-3 py-2 text-sm outline-none focus:border-muted'
export const F=({l,children}:{l:string;children:React.ReactNode})=><label className="grid gap-1 text-xs text-muted">{l}{children}</label>
const Info=({l,v}:{l:string;v?:string|number|null})=>v?<div><dt className="text-xs text-muted">{l}</dt><dd className="whitespace-pre-line text-sm">{v}</dd></div>:null
const pretty=(s:string|null)=>(s??'').split(' → ').map(x=>STATUS[x]??PRIO[x]??x).join(' → ')
export default function TicketCard({t,today,names,people}:{t:Ticket;today:string;names:Record<string,string>;people:Person[]}){
  const open=!CLOSED.includes(t.status)
  const late=open&&!!t.due_date&&t.due_date<today
  const openedLocal=new Date(t.opened_at).toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'})
  const leadDays=t.scheduled_date?daysTo(t.scheduled_date,openedLocal):null
  const leadRisk=open&&leadDays!==null&&leadDays<7
  const rel=t.due_date?(()=>{const d=daysTo(t.due_date,today);return d<0?`${-d} d de atraso`:d===0?'vence hoje':d===1?'vence amanhã':`em ${d} d`})():''
  const done=t.checklist.filter(c=>c.done).length
  const ev=[...t.events].sort((a,b)=>b.created_at.localeCompare(a.created_at)).slice(0,8)
  const latestComment=[...t.comments].sort((a,b)=>b.created_at.localeCompare(a.created_at))[0]
  const commentText=(latestComment?.body??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  const riskWords=['atrasad','nao chegou','sem previsao','indisponivel','cancelad','nao sera possivel','urgente','bloquead','impedid','sem equipamento']
  const attentionWords=['aguardando','pendente','depend','fornecedor','terceiro','aprovacao','previsao','entrega','agendad','confirmar','retorno']
  const updateRisk=!!latestComment&&riskWords.some(w=>commentText.includes(w))
  const updateAttention=!!latestComment&&!updateRisk&&attentionWords.some(w=>commentText.includes(w))
  const updateAge=latestComment?ago(latestComment.created_at):null
  return <details className="rounded-xl border border-line bg-surface">
    <summary className="flex cursor-pointer list-none flex-col gap-2 p-4 [&::-webkit-details-marker]:hidden">
      <div className="flex flex-wrap items-center gap-2"><span className="text-xs text-muted">#{t.number}</span><span className="font-medium">{t.title}</span>
        <span className={`rounded-md px-2 py-0.5 text-xs ${PRIO_COLOR[t.priority]}`}>{PRIO[t.priority]}</span>
        <span className="rounded-md bg-surface2 px-2 py-0.5 text-xs">{STATUS[t.status]}</span>
        {late&&<span className="rounded-md bg-red-500/15 px-2 py-0.5 text-xs text-red-300">Atrasado</span>}{leadRisk&&<span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-xs text-amber-300">Risco de antecedência</span>}{t.urgent&&<span className="rounded-md bg-red-500/25 px-2 py-0.5 text-xs text-red-200">Urgente</span>}{t.needs_review&&<span className="rounded-md bg-violet-500/20 px-2 py-0.5 text-xs text-violet-200">Revisar</span>}</div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {t.requester_name&&<span>Solicitante: {t.requester_name}</span>}<span>Abertura {fmt(t.opened_at.slice(0,10))}</span>
        {t.due_date&&<span className={late?'text-red-400':''}>Prazo {fmt(t.due_date)} ({rel})</span>}
        <span>Responsável: {names[t.assignee_id??'']??'—'}</span>{open&&<span>Sem atualização há {ago(t.updated_at)}</span>}</div>
      {leadRisk&&<div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-sm"><p className="font-medium text-amber-300">Atenção preventiva: antecedência inferior a 7 dias</p><p className="mt-1 text-xs text-muted">A data necessária ({fmt(t.scheduled_date)}) está a {leadDays} dia(s) da abertura. Verifique equipamento reserva, possibilidade de antecipação e comunique o responsável.</p></div>}
      {t.attention&&<p className="rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-200">{t.attention}</p>}
      {t.next_action&&<p className="text-xs text-muted">Próxima ação: {t.next_action}</p>}
      {latestComment&&<div className={"rounded-lg border px-3 py-2 "+(updateRisk?"border-red-500/30 bg-red-500/10":updateAttention?"border-amber-500/30 bg-amber-500/10":"border-line bg-surface2")}>
        <div className="flex flex-wrap items-center gap-2"><p className="text-xs font-semibold">Atualização mais recente</p><span className="text-[11px] text-muted">há {updateAge}</span>{updateRisk&&<span className="rounded px-2 py-0.5 text-[10px] font-medium text-red-300">Possível impedimento</span>}{updateAttention&&<span className="rounded px-2 py-0.5 text-[10px] font-medium text-amber-300">Acompanhar</span>}</div>
        <p className="mt-1 whitespace-pre-line text-sm">{latestComment.body}</p>
        {(updateRisk||updateAttention)&&<p className="mt-2 text-xs text-muted">{updateRisk?'Sugestão: confirme o impacto no prazo e alinhe uma alternativa com o responsável.':'Sugestão: confirme quem está responsável pela pendência e quando haverá retorno.'}</p>}
      </div>}
    </summary>
    <div className="grid gap-6 border-t border-line p-4 lg:grid-cols-3">
      <div className="space-y-3"><dl className="space-y-3"><Info l="Descrição" v={t.description}/><Info l="Data em que o colaborador precisa" v={t.scheduled_date?fmt(t.scheduled_date):null}/><Info l="Impacto no colaborador" v={t.impact}/><Info l="Dependências" v={t.dependencies}/><Info l="Equipamento" v={t.equipment}/><Info l="Departamento" v={t.department}/><Info l="Categoria" v={t.category}/><Info l="Observações" v={t.notes}/>
        <Info l="Tempo" v={t.est_minutes||t.spent_minutes?`estimado ${t.est_minutes??'—'} min · usado ${t.spent_minutes??'—'} min`:null}/></dl></div>
      <div className="space-y-4">
        <div><h3 className="mb-1 text-sm font-semibold">Checklist {t.checklist.length>0&&<span className="font-normal text-muted">({done}/{t.checklist.length})</span>}</h3>
          <ul>{t.checklist.map(c=><li key={c.id}><form action={toggleCheck.bind(null,c.id,!c.done)}><button className="flex w-full items-center gap-2 py-1.5 text-left text-sm"><span className={`grid size-5 shrink-0 place-items-center rounded border ${c.done?'border-accent bg-accent text-bg':'border-muted'}`}>{c.done&&<Check size={12}/>}</span><span className={c.done?'text-muted line-through':''}>{c.text}</span></button></form></li>)}</ul>
          <form action={addCheck.bind(null,t.id)} className="mt-2 flex gap-2"><input name="text" required placeholder="Novo item" className={inp}/><button className="rounded-lg border border-line px-3 text-sm">Adicionar</button></form></div>
        <div><h3 className="mb-1 text-sm font-semibold">Comentários</h3><ul className="space-y-2">{[...t.comments].sort((a,b)=>a.created_at.localeCompare(b.created_at)).map(c=><li key={c.id} className="rounded-lg bg-surface2 px-3 py-2 text-sm"><span className="block text-xs text-muted">{names[c.user_id??'']??'—'} · {new Date(c.created_at).toLocaleString('pt-BR',{timeZone:tz,day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</span><span className="whitespace-pre-line">{c.body}</span></li>)}</ul><form action={addComment.bind(null,t.id)} className="mt-2 flex gap-2"><input name="body" required placeholder="Comentar para a equipe" className={inp}/><button className="rounded-lg border border-line px-3 text-sm">Enviar</button></form></div>
        <div><h3 className="mb-1 text-sm font-semibold">Histórico</h3><ul className="space-y-1 text-xs text-muted">{ev.map(e=><li key={e.id}>{new Date(e.created_at).toLocaleString('pt-BR',{timeZone:tz,day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})} · {e.kind}{e.detail&&e.kind!=='criado'?`: ${pretty(e.detail)}`:''}{e.user_id&&names[e.user_id]?` (${names[e.user_id]})`:''}</li>)}</ul></div></div>
      <form action={updateTicket.bind(null,t.id)} className="grid content-start gap-2"><h3 className="text-sm font-semibold">Atualizar</h3>
        <F l="Status"><select name="status" defaultValue={t.status} className={inp}>{Object.entries(STATUS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>
        <F l="Prioridade"><select name="priority" defaultValue={t.priority} className={inp}>{Object.entries(PRIO).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>
        <F l="Prazo de atendimento"><input type="date" name="due_date" defaultValue={t.due_date??''} className={inp}/></F>
        <F l="Data em que o colaborador precisa"><input type="date" name="scheduled_date" defaultValue={t.scheduled_date??''} className={inp}/></F>
        <F l="Responsável"><select name="assignee_id" defaultValue={t.assignee_id??''} className={inp}><option value="">Ninguém</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></F>
        <F l="Atenção especial (aparece na listagem)"><input name="attention" defaultValue={t.attention??''} className={inp}/></F>
        <F l="Próxima ação"><input name="next_action" defaultValue={t.next_action??''} className={inp}/></F>
        <F l="Tempo usado (min)"><input type="number" min="0" name="spent_minutes" defaultValue={t.spent_minutes??''} className={inp}/></F>
        <button className="rounded-lg bg-accent py-2 text-sm font-semibold text-bg active:scale-[.98]">Salvar alterações</button><DeleteButton id={t.id} label="chamado" action={deleteTicket} className="w-full justify-center"/></form>
    </div></details>
}
