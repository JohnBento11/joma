'use client'
import {useEffect,useRef,useState} from 'react'
import {Check,ChevronDown,CheckCircle2,RotateCcw,Loader2,MessageSquareText} from 'lucide-react'
import {useRouter} from 'next/navigation'
import TicketActivity from '@/components/ticket-activity'
import {useFormStatus} from 'react-dom'
import DeleteButton from '@/components/delete-button'
import {deleteTicket,updateTicket,addCheck,toggleCheck,getTicketDetails,setTicketResolved} from '@/lib/ticket-actions'
import {type Ticket,type TicketListRow,type Person,STATUS,PRIO,PRIO_COLOR,CLOSED,fmt,tz} from '@/lib/tickets'
import {analyzeTicketFull,riskKey,type Analysis} from '@/lib/intelligence'
import GeminiTicketAnalysis from '@/components/gemini-ticket-analysis'
import {AnimatePresence,motion,useReducedMotion} from 'motion/react'
import {BRAND_EASE,BRAND_MOTION,panelEnter,panelVisible,panelExit} from '@/lib/brand-motion'
import {F,inp} from '@/components/form-fields'
export {F,inp} from '@/components/form-fields'
const Info=({l,v}:{l:string;v?:string|number|null})=>v?<div><dt className="text-xs text-muted">{l}</dt><dd className="whitespace-pre-line text-sm">{v}</dd></div>:null
const pretty=(s:string|null)=>(s??'').split(' → ').map(x=>STATUS[x]??PRIO[x]??x).join(' → ')
function PendingButton({children,className=""}:{children:React.ReactNode;className?:string}){const {pending}=useFormStatus();return <button disabled={pending} className={className+" joma-press disabled:opacity-50"}>{pending?"Salvando…":children}</button>}
function ResolveButton({open}:{open:boolean}){const {pending}=useFormStatus();const Icon=open?CheckCircle2:RotateCcw;return <button disabled={pending} className="joma-ticket-command joma-ticket-complete disabled:opacity-50">{pending?<Loader2 size={14} className="animate-spin"/>:<Icon size={14}/>} {pending?'Salvando…':open?'Concluir':'Reabrir'}</button>}
function TicketDetails({t,names,people,intelligence}:{t:Ticket;names:Record<string,string>;people:Person[];intelligence:Analysis}){
  const open=!CLOSED.includes(t.status)
  const done=t.checklist.filter(c=>c.done).length
  const ev=[...t.events].sort((a,b)=>b.created_at.localeCompare(a.created_at)).slice(0,20)
  return <div className="grid gap-3 border-t border-line p-4">
      <div className="space-y-3">{open&&<details className="joma-subblock" open><summary>Investigação com Gemini</summary><GeminiTicketAnalysis ticketId={t.id}/></details>}<details className="joma-subblock"><summary>Dados da solicitação</summary><dl className="space-y-3"><Info l="Descrição" v={t.description}/><Info l="Impacto no colaborador" v={t.impact}/><Info l="Dependências" v={t.dependencies}/><Info l="Equipamento" v={t.equipment}/><Info l="Departamento" v={t.department}/><Info l="Categoria" v={t.category}/><Info l="Observações" v={t.notes}/>
        <Info l="Tempo" v={t.est_minutes||t.spent_minutes?`estimado ${t.est_minutes??'—'} min · usado ${t.spent_minutes??'—'} min`:null}/></dl></details></div>
      <div className="space-y-4">
        <details className="joma-subblock"><summary>Checklist {t.checklist.length>0&&<span className="font-normal text-muted">({done}/{t.checklist.length})</span>}</summary>
          <ul>{t.checklist.map(c=><li key={c.id}><form action={toggleCheck.bind(null,c.id,!c.done)}><button className="flex w-full items-center gap-2 py-1.5 text-left text-sm"><span className={`grid size-5 shrink-0 place-items-center rounded border ${c.done?'border-accent bg-accent text-bg':'border-muted'}`}>{c.done&&<Check size={12}/>}</span><span className={c.done?'text-muted line-through':''}>{c.text}</span></button></form></li>)}</ul>
          <form action={addCheck.bind(null,t.id)} className="mt-2 flex gap-2"><input name="text" required placeholder="Novo item" className={inp}/><PendingButton className="rounded-lg border border-line px-3 text-sm">Adicionar</PendingButton></form></details>
        <details className="joma-subblock"><summary>Histórico</summary><ul className="space-y-1 text-xs text-muted">{ev.map(e=><li key={e.id}>{new Date(e.created_at).toLocaleString('pt-BR',{timeZone:tz,day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})} · {e.kind}{e.detail&&e.kind!=='criado'?`: ${pretty(e.detail)}`:''}{e.user_id&&names[e.user_id]?` (${names[e.user_id]})`:''}</li>)}</ul></details></div>
      <details className="joma-subblock"><summary>Editar chamado</summary><form action={updateTicket.bind(null,t.id)} className="grid content-start gap-2 sm:grid-cols-2">
        <F l="Descrição"><textarea name="description" defaultValue={t.description??''} rows={4} className={inp}/></F><F l="Status"><select name="status" defaultValue={t.status} className={inp}>{Object.entries(STATUS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>
        <F l="Prioridade"><select name="priority" defaultValue={t.priority} className={inp}>{Object.entries(PRIO).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>
        <F l="Prazo de atendimento"><input type="date" name="due_date" defaultValue={t.due_date??''} className={inp}/></F>
        <F l="Data necessária (opcional)"><input type="date" name="scheduled_date" defaultValue={t.scheduled_date??''} className={inp}/></F>
        <F l="Responsável"><select name="assignee_id" defaultValue={t.assignee_id??''} className={inp}><option value="">Ninguém</option>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></F>
        <F l="Atenção especial (aparece na listagem)"><input name="attention" defaultValue={t.attention??''} className={inp}/></F>
        <F l="Próxima ação"><input name="next_action" defaultValue={t.next_action??''} className={inp}/></F>
        <F l="Tempo usado (min)"><input type="number" min="0" name="spent_minutes" defaultValue={t.spent_minutes??''} className={inp}/></F>
        <PendingButton className="rounded-lg bg-accent py-2 text-sm font-semibold text-bg">Salvar alterações</PendingButton><DeleteButton id={t.id} label="chamado" action={deleteTicket} className="w-full justify-center"/></form></details>
    </div>
}
export default function TicketCard({t,today,names,people,analysis}:{t:TicketListRow;today:string;names:Record<string,string>;people:Person[];analysis?:Analysis}){
  const open=!CLOSED.includes(t.status)
  const a=analysis??analyzeTicketFull(t,today)
  const router=useRouter()
  const [panel,setPanel]=useState<'details'|'activity'|null>(null)
  const expanded=panel!==null
  const [detail,setDetail]=useState<Ticket|null>(null)
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState(false)
  const reduced=useReducedMotion()
  const version=useRef(0)
  async function load(){const request=++version.current;setLoading(true);setError(false);try{const result=await getTicketDetails(t.id);if(request!==version.current)return false;if(result)setDetail(result);setError(!result);return !!result}catch{if(request===version.current)setError(true);return false}finally{if(request===version.current)setLoading(false)}}
  useEffect(()=>{if(expanded)void load()},[expanded,t.updated_at,t.id])
  async function refreshActivity(){const ok=await load();router.refresh();if(!ok)throw new Error('Falha ao consultar chamado')}
  return <article id={`chamado-${t.id}`} className={`joma-ticket joma-ticket-card joma-ticket-${open?riskKey(a):"closed"}`}>
    <div className={`joma-ticket-row ${!open?'joma-ticket-row-closed':''}`}>
      <div className="joma-ticket-identity">
        <div className="joma-ticket-meta"><span className="font-mono">#{t.number}</span><span className="joma-ticket-status">{STATUS[t.status]}</span>{(t.priority==='critica'||t.priority==='alta')&&<span className="joma-ticket-priority">{PRIO[t.priority]}</span>}</div>
        <h3 className="joma-ticket-title">{t.title}</h3>
        {t.requester_name&&<p className="joma-requester">{t.requester_name}{t.department?' · '+t.department:''}</p>}
        <div className="joma-ticket-dates">{a.needDate?<span>Necessidade <strong>{fmt(a.needDate)}{a.needTime?' '+a.needTime:''}</strong></span>:t.due_date?<span>Prazo <strong>{fmt(t.due_date)}</strong></span>:null}{a.etaDate&&<span>Previsão <strong>{fmt(a.etaDate)}</strong></span>}{a.needDate&&t.due_date&&a.needDate!==t.due_date&&<span>Prazo <strong>{fmt(t.due_date)}</strong></span>}{t.resolved_at&&<span>Concluído {fmt(t.resolved_at.slice(0,10))}</span>}</div>
      </div>
      {open&&<div className="joma-ticket-diagnosis"><p className="text-xs font-semibold">Gemini · Investigação contextual</p><p className="mt-1 text-xs text-muted">Abra os detalhes para investigar este chamado e receber um plano de ação.</p></div>}
      <div className="joma-ticket-actions">
        <button type="button" className={`joma-ticket-command ${panel==='details'?'is-active':''}`} aria-expanded={panel==='details'} aria-controls={`detalhes-${t.id}`} onClick={()=>setPanel(p=>p==='details'?null:'details')}><ChevronDown size={16} className={`joma-chevron ${panel==='details'?'rotate-180':''}`}/>{panel==='details'?'Recolher':'Detalhes'}</button>
        <button type="button" onClick={()=>setPanel(p=>p==='activity'?null:'activity')} aria-expanded={panel==='activity'} aria-controls={`detalhes-${t.id}`} className={`joma-ticket-command ${panel==='activity'?'is-active':''}`}><MessageSquareText size={15}/>Atualizações</button>
        {(open||t.status==='resolvido')&&<form action={setTicketResolved.bind(null,t.id,open)}><ResolveButton open={open}/></form>}
      </div>
    </div>
    <AnimatePresence initial={false}>{expanded&&<motion.div key={panel} id={`detalhes-${t.id}`} initial={reduced?false:panelEnter} animate={panelVisible} exit={reduced?{opacity:1}:{...panelExit,transition:{duration:BRAND_MOTION.panelExit,ease:BRAND_EASE}}} transition={{duration:reduced?0:BRAND_MOTION.panelEnter,ease:BRAND_EASE}}>{error&&detail&&<p role="alert" className="border-t border-line p-3 text-xs text-muted">Não foi possível atualizar os detalhes. Os dados abaixo podem estar desatualizados. <button type="button" onClick={()=>void load()} className="font-semibold text-accent">Tentar novamente</button></p>}{loading&&!detail?<p className="border-t border-line p-4 text-sm text-muted" role="status">Carregando detalhes…</p>:error&&!detail?<button className="p-4 text-sm text-accent" onClick={()=>void load()}>Não foi possível carregar. Tentar novamente</button>:detail&&(panel==='activity'?<TicketActivity t={detail} names={names} onSaved={refreshActivity}/>:<TicketDetails t={detail} names={names} people={people} intelligence={a}/>)}</motion.div>}</AnimatePresence>
  </article>
}
