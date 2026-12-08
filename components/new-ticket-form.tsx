'use client'
import {useEffect,useRef,useState,useMemo} from 'react'
import {useRouter} from 'next/navigation'
import {Plus,Loader2,ChevronDown,AlertTriangle,CheckCircle2} from 'lucide-react'
import {AnimatePresence,motion,useReducedMotion} from 'motion/react'
import {BRAND_EASE,BRAND_MOTION,panelEnter,panelVisible,panelExit} from '@/lib/brand-motion'
import {submitTicket} from '@/lib/ticket-actions'
import {analyzeTicketFull} from '@/lib/intelligence'
import {PRIO,type Person} from '@/lib/tickets'
import {F,inp} from '@/components/form-fields'
import {IntelligenceSummary} from '@/components/ticket-intelligence'
export default function NewTicketForm({people,userId,today,initialTitle=''}:{people:Person[];userId:string;today:string;initialTitle?:string}){
  const router=useRouter()
  const [open,setOpen]=useState(!!initialTitle),[isSubmitting,setSubmitting]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState(false),[uncertain,setUncertain]=useState(false)
  const [draft,setDraft]=useState<Record<string,string>>({title:initialTitle})
  const [duplicates,setDuplicates]=useState<{id:string;number:number;title:string}[]>([])
  const form=useRef<HTMLFormElement>(null),lock=useRef(false),attempt=useRef<string|null>(null),submitted=useRef<FormData|null>(null)
  const reduced=useReducedMotion()
  useEffect(()=>{const listener=(e:KeyboardEvent)=>{if(e.altKey&&!e.ctrlKey&&e.key.toLowerCase()==='n'){e.preventDefault();setOpen(true);requestAnimationFrame(()=>form.current?.querySelector<HTMLInputElement>('input[name=title]')?.focus())}if(e.altKey&&e.key.toLowerCase()==='f'){e.preventDefault();document.getElementById('ticket-search')?.focus()}};window.addEventListener('keydown',listener);return()=>window.removeEventListener('keydown',listener)},[])
  const analysis=useMemo(()=>analyzeTicketFull({title:draft.title??'',description:draft.description??null,equipment:draft.equipment??null,category:draft.category??null,attention:draft.attention??null,impact:draft.impact??null,dependencies:draft.dependencies??null,next_action:draft.next_action??null,notes:null,opened_at:today+'T12:00:00Z',updated_at:today+'T12:00:00Z',due_date:draft.due_date||null,scheduled_date:draft.scheduled_date||null,status:'novo',comments:[]},today),[draft,today])
  function changed(e:React.FormEvent<HTMLFormElement>){const data=new FormData(e.currentTarget);const fields:Record<string,string>={};data.forEach((v,k)=>{if(typeof v==='string')fields[k]=v});setDraft(fields);setDuplicates([]);setError('');setSuccess(false)}
  async function send(confirm=false){
    if(lock.current||!form.current)return
    lock.current=true;setSubmitting(true);setError('');setSuccess(false)
    try{
      attempt.current??=crypto.randomUUID()
      // Preserve the original payload for ambiguous retries, and only confirm the same duplicate warning.
      const data=(confirm||uncertain)&&submitted.current?submitted.current:new FormData(form.current)
      data.set('attempt_id',attempt.current);if(confirm)data.set('confirm_duplicate','yes');else if(!uncertain)data.delete('confirm_duplicate')
      submitted.current=data
      const result=await submitTicket(data)
      setUncertain(false)
      if(result.ok){attempt.current=null;submitted.current=null;setDuplicates([]);form.current.reset();setDraft({});setSuccess(true);setOpen(false);router.refresh()}
      else if(result.duplicates){setDuplicates(result.duplicates)}
      else setError(result.error??'Não foi possível salvar. Tente novamente.')
    }catch{setUncertain(true);setError('Não foi possível confirmar o envio. Tente novamente: a mesma tentativa não cria outro chamado.')}
    finally{lock.current=false;setSubmitting(false)}
  }
  return <section className={open?"rounded-xl border border-line bg-surface":"joma-new-ticket-closed"}>
    <button type="button" className={open?"joma-press flex w-full items-center justify-between gap-3 p-4 text-left":"joma-new-ticket-trigger joma-press"} aria-expanded={open} onClick={()=>{if(!lock.current&&!uncertain)setOpen(v=>!v)}}><span className="flex items-center gap-2 font-semibold"><span className="grid size-8 place-items-center rounded-lg bg-surface2 text-accent"><Plus size={18}/></span>Novo chamado <kbd className="hidden text-xs font-normal text-muted sm:inline">Alt + N</kbd></span><ChevronDown size={18} className={`joma-chevron ${open?'rotate-180':''}`}/></button>
    {success&&<p role="status" className="flex items-center gap-2 px-4 pb-3 text-sm text-accent"><CheckCircle2 size={16}/>Chamado criado com sucesso.</p>}
    <AnimatePresence initial={false}>{open&&<motion.div initial={reduced?false:panelEnter} animate={panelVisible} exit={reduced?{opacity:1}:{...panelExit,transition:{duration:BRAND_MOTION.panelExit,ease:BRAND_EASE}}} transition={{duration:reduced?0:BRAND_MOTION.panelEnter,ease:BRAND_EASE}}>
      <form ref={form} onChange={changed} onSubmit={e=>{e.preventDefault();void send()}} className="space-y-4 border-t border-line p-4">
        <fieldset disabled={isSubmitting||uncertain} className="grid gap-3 sm:grid-cols-2">
          <F l="Título *"><input name="title" required maxLength={200} defaultValue={draft.title??''} className={inp}/></F>
          <F l="Solicitante"><input name="requester_name" defaultValue={draft.requester_name} className={inp}/></F>
          <div className="sm:col-span-2"><F l="Descrição — contexto, tentativas, dependências e datas"><textarea name="description" rows={5} defaultValue={draft.description} className={inp} placeholder="Explique a necessidade real, o que já foi tentado e se existe uma janela ou compromisso."/></F></div>
          <F l="Prazo de atendimento"><input name="due_date" type="date" defaultValue={draft.due_date} className={inp}/></F>
          <F l="Data necessária (opcional)"><input name="scheduled_date" type="date" defaultValue={draft.scheduled_date} className={inp}/></F>
          <F l="Prioridade"><select name="priority" defaultValue={draft.priority??'media'} className={inp}>{Object.entries(PRIO).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>
          <F l="Responsável"><select name="assignee_id" defaultValue={draft.assignee_id??userId} className={inp}>{people.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></F>
          <details className="joma-subblock sm:col-span-2"><summary>Informações adicionais</summary><div className="grid gap-3 sm:grid-cols-2">{[['department','Departamento'],['equipment','Equipamento (se aplicável)'],['category','Categoria'],['attention','Atenção especial'],['impact','Impacto no trabalho'],['dependencies','Dependências'],['next_action','Próxima ação']].map(([name,label])=><F l={label} key={name}><input name={name} defaultValue={draft[name]} className={inp}/></F>)}<F l="Tempo estimado (min)"><input name="est_minutes" type="number" min="0" defaultValue={draft.est_minutes} className={inp}/></F></div></details>
        </fieldset>
        {(draft.description?.trim()||draft.scheduled_date)&&<div aria-live="polite"><p className="mb-2 text-xs font-semibold text-accent">Prévia preventiva · antes de salvar</p><IntelligenceSummary analysis={analysis} compact/></div>}
        {duplicates.length>0&&<div role="alert" className="joma-insight joma-insight-warning"><p className="flex items-center gap-2 text-sm font-semibold"><AlertTriangle size={16}/>Possíveis chamados duplicados na última hora</p>{duplicates.map(d=><a key={d.id} href={`/corp/chamados?ticket=${d.id}`} target="_blank" rel="noreferrer" className="mt-2 block text-xs underline">#{d.number} · {d.title}</a>)}<p className="mt-2 text-xs">Confira os chamados antes de criar outro. Se for realmente uma solicitação diferente, confirme abaixo.</p><button type="button" disabled={isSubmitting} onClick={()=>void send(true)} className="joma-press mt-3 rounded-lg border border-current px-3 py-2 text-xs font-semibold">{isSubmitting?'Salvando…':'Criar mesmo assim'}</button></div>}
        {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={isSubmitting||(!uncertain&&duplicates.length>0)} className="joma-press flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{isSubmitting&&<Loader2 size={16} className="animate-spin"/>}{isSubmitting?'Criando chamado…':uncertain?'Verificar envio anterior':'Criar chamado'}</button>
      </form>
    </motion.div>}</AnimatePresence>
  </section>
}
