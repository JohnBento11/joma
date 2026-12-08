'use client'
import {useEffect,useRef,useState} from 'react'
import {MessageSquarePlus,History,Loader2,CheckCircle2,RefreshCw} from 'lucide-react'
import {registerTicketUpdate,saveTicketProgress} from '@/lib/ticket-actions'
import {type Ticket,STATUS,PRIO,CLOSED,tz} from '@/lib/tickets'
import {F,inp} from '@/components/form-fields'

const time=(d:string)=>new Date(d).toLocaleString('pt-BR',{timeZone:tz,day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
const pretty=(s:string|null)=>(s??'').split(' → ').map(v=>STATUS[v]??PRIO[v]??v).join(' → ')
export default function TicketActivity({t,names,onSaved}:{t:Ticket;names:Record<string,string>;onSaved:()=>Promise<void>}){
  const [body,setBody]=useState('')
  const [status,setStatus]=useState(t.status)
  const [next,setNext]=useState(t.next_action??'')
  const [busy,setBusy]=useState<'comment'|'progress'|'refresh'|null>(null)
  const [error,setError]=useState('')
  const [success,setSuccess]=useState('')
  const [retry,setRetry]=useState(false)
  const [limit,setLimit]=useState(8)
  const attempt=useRef<string|null>(null)
  const lock=useRef(false)
  const closed=CLOSED.includes(t.status)
  useEffect(()=>{setStatus(t.status);setNext(t.next_action??'')},[t.status,t.next_action,t.updated_at])
  const timeline=[
    ...t.comments.map(c=>({id:'comment-'+c.id,kind:'Atualização',text:c.body,when:c.created_at,user:c.user_id,comment:true})),
    ...t.events.map(e=>({id:'event-'+e.id,kind:e.kind==='criado'?'Chamado aberto':e.kind==='status'?'Mudança de status':e.kind,text:e.kind==='criado'?'':pretty(e.detail),when:e.created_at,user:e.user_id,comment:false})),
  ].sort((a,b)=>b.when.localeCompare(a.when)||a.id.localeCompare(b.id))
  async function sendComment(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();if(lock.current||!body.trim())return
    lock.current=true;setBusy('comment');setError('');setSuccess('')
    attempt.current??=crypto.randomUUID()
    let persisted=false
    try{
      const r=await registerTicketUpdate(t.id,attempt.current,body)
      if(!r.ok){setError(r.error??'Não foi possível confirmar a atualização.');setRetry(true);return}
      persisted=true;attempt.current=null;setBody('');setRetry(false);setSuccess('Atualização registrada. Reanalisando chamado e fila…')
      await onSaved();setSuccess('Atualização registrada com sucesso.')
    }catch{if(persisted){setError('Atualização salva, mas não foi possível recarregar a tela.');setRetry(false)}else{setRetry(true);setError('Envio não confirmado. Tente novamente com a mesma tentativa para evitar duplicidade.')}}
    finally{lock.current=false;setBusy(null)}
  }
  async function sendProgress(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();if(lock.current)return
    lock.current=true;setBusy('progress');setError('');setSuccess('')
    let saved=false
    try{const r=await saveTicketProgress(t.id,t.updated_at,status,next);if(!r.ok){setError(r.error??'Não foi possível salvar.');return}saved=true;setSuccess('Andamento salvo. Reanalisando chamado e fila…');await onSaved();setSuccess('Andamento atualizado.')}
    catch{setError(saved?'Andamento salvo, mas não foi possível recarregar a tela.':'Não foi possível confirmar o salvamento. Recarregue antes de tentar novamente.')}
    finally{lock.current=false;setBusy(null)}
  }
  async function refresh(){
    if(lock.current)return;lock.current=true;setBusy('refresh');setError('')
    try{await onSaved()}catch{setError('Não foi possível recarregar o histórico.')}finally{lock.current=false;setBusy(null)}
  }
  return <section className="joma-activity space-y-4 border-t border-line p-4" aria-label="Atualizações e acompanhamento">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="flex items-center gap-2 font-semibold"><History size={18} className="text-accent"/> Central de acompanhamento</h3><p className="mt-1 text-xs text-muted">Registre o que aconteceu. O JOMA considera cada atualização na próxima análise.</p></div><button type="button" onClick={refresh} disabled={!!busy} className="joma-press inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs text-muted disabled:opacity-50"><RefreshCw size={14} className={busy==='refresh'?'animate-spin':''}/> Atualizar</button></div>
    <form onSubmit={sendComment} className="space-y-2 rounded-xl border border-line bg-surface2 p-3">
      <label className="block text-xs font-semibold" htmlFor={'update-'+t.id}>Nova atualização</label>
      <textarea id={'update-'+t.id} className={inp+' min-h-24 bg-surface'} value={body} onChange={e=>setBody(e.target.value)} disabled={!!busy||retry} required maxLength={2000} placeholder="O que foi feito, resultado dos testes, retorno recebido, bloqueios ou próximos passos…"/>
      <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-[11px] text-muted">{body.length}/2000 · Visível à equipe no JOMA</span><button disabled={!!busy||!body.trim()} className="joma-press inline-flex items-center gap-2 rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy==='comment'?<Loader2 size={14} className="animate-spin"/>:<MessageSquarePlus size={14}/>} {retry?'Tentar novamente':busy==='comment'?'Registrando…':'Registrar atualização'}</button></div>
    </form>
    {!closed&&<form onSubmit={sendProgress} className="grid items-end gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1fr_2fr_auto]">
      <F l="Status atual"><select value={status} onChange={e=>setStatus(e.target.value)} disabled={!!busy||retry} className={inp}>{Object.entries(STATUS).filter(([k])=>!CLOSED.includes(k)).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>
      <F l="Próxima ação da equipe"><input value={next} onChange={e=>setNext(e.target.value)} maxLength={1000} disabled={!!busy||retry} className={inp} placeholder="Qual é a próxima providência?"/></F>
      <button disabled={!!busy||retry||(status===t.status&&next===(t.next_action??''))} className="joma-press rounded-lg border border-accent px-3 py-2 text-xs font-semibold text-accent disabled:opacity-40">{busy==='progress'?'Salvando…':'Salvar andamento'}</button>
    </form>}
    {error&&<p role="alert" className="joma-insight joma-insight-warning text-xs">{error}</p>}
    {success&&<p role="status" className="flex items-center gap-2 text-xs text-accent"><CheckCircle2 size={14}/>{success}</p>}
    <div><h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Linha do tempo · {timeline.length} registro(s)</h4>
      {timeline.length?<ol className="joma-timeline space-y-3">{timeline.slice(0,limit).map(item=><li key={item.id} className="relative border-l border-line pl-4"><span className={`absolute -left-1 top-1.5 size-2 rounded-full ${item.comment?'bg-accent':'bg-muted'}`}/><div className="flex flex-wrap gap-x-2 text-[11px] text-muted"><strong className="text-text">{item.kind}</strong><span>{time(item.when)}</span>{item.user&&names[item.user]&&<span>· {names[item.user]}</span>}</div>{item.text&&<p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed">{item.text}</p>}</li>)}</ol>:<p className="text-xs text-muted">Ainda não há registros de acompanhamento.</p>}
      {limit<timeline.length&&<button type="button" onClick={()=>setLimit(n=>n+8)} className="mt-3 text-xs font-semibold text-accent">Carregar mais registros</button>}
    </div>
  </section>
}
