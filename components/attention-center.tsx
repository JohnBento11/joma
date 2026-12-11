'use client'
import {useState} from 'react'
import Link from 'next/link'
import {ArrowUpRight,BrainCircuit,Focus,ShieldAlert,Eye,ChevronDown} from 'lucide-react'
import type {AttentionItem} from '@/lib/attention'

const label={immediate:'Atenção imediata',anticipated:'Risco antecipado',review:'Verificar contexto'}
const accent={immediate:'border-red-300/70',anticipated:'border-amber-300/70',review:'border-line'}
export default function AttentionCenter({items}:{items:AttentionItem[]}){
 const [focused,setFocused]=useState(false)
 const [index,setIndex]=useState(0)
 const [limit,setLimit]=useState(8)
 const [dismissed,setDismissed]=useState<string[]>([])
 const visible=items.filter(i=>!dismissed.includes(i.id))
 const current=visible[Math.min(index,Math.max(0,visible.length-1))]
 const counts={immediate:visible.filter(i=>i.priority==='immediate').length,anticipated:visible.filter(i=>i.priority==='anticipated').length,review:visible.filter(i=>i.priority==='review').length}
 const card=(item:AttentionItem)=> <article key={item.id} className={`min-w-0 rounded-2xl border bg-surface p-4 sm:p-5 ${accent[item.priority]}`}>
   <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-semibold uppercase tracking-wide text-accent">{label[item.priority]}</span><span className="text-xs text-muted">Chamado #{item.ticketNumber}</span></div>
   <h3 className="break-words text-base font-semibold sm:text-lg">{item.title}</h3>
   <p className="mt-2 break-words text-sm leading-relaxed">{item.reason}</p>
   <div className="mt-4 rounded-xl bg-surface2 p-3"><p className="text-xs font-semibold text-muted">Próxima ação sugerida</p><p className="mt-1 text-sm">{item.nextAction}</p></div>
   <details className="mt-3 rounded-lg border border-line p-3"><summary className="flex cursor-pointer items-center justify-between gap-2 text-sm font-medium">Por que o JOMA sinalizou? <ChevronDown size={16}/></summary><p className="mt-2 text-sm text-muted">{item.evidence?'Fonte: '+item.evidence.source+' — '+item.evidence.excerpt:'A análise existente não disponibilizou um trecho original verificável. Consulte o chamado antes de agir.'}</p><p className="mt-2 text-xs text-muted">Alerta operacional por critérios verificáveis; para investigação contextual, abra o chamado e use o Gemini.</p></details>
   <div className="mt-4 flex flex-wrap items-center gap-3"><Link className="inline-flex min-h-11 items-center gap-1 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-bg" href={`/corp/chamados?ticket=${encodeURIComponent(item.ticketId)}`}>Consultar chamado <ArrowUpRight size={16}/></Link><button type="button" onClick={()=>{setDismissed(x=>[...x,item.id]);setIndex(0)}} className="min-h-11 rounded-lg border border-line px-4 py-2 text-sm">Ocultar nesta sessão</button></div>
 </article>
 return <section aria-label="Central de atenção" className="space-y-5">
  <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-accent">JOMA · Monitoramento operacional</p><h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">O que merece sua atenção?</h2><p className="mt-2 max-w-2xl text-sm text-muted">Menos ruído. Mais clareza para perceber riscos e decidir o próximo passo.</p></div><button type="button" onClick={()=>{setFocused(x=>!x);setIndex(0)}} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold"><Focus size={17}/>{focused?'Ver todas as prioridades':'Modo foco'}</button></div>
  <div className="grid grid-cols-3 gap-2 sm:gap-3">{([{key:'immediate',title:'Imediata',icon:ShieldAlert},{key:'anticipated',title:'Antecipada',icon:BrainCircuit},{key:'review',title:'Verificar',icon:Eye}] as const).map(({key,title,icon:Icon})=><div key={key} className="min-w-0 rounded-xl border border-line bg-surface p-3 sm:p-4"><Icon size={18} className="mb-2 text-accent"/><strong className="block text-2xl tabular-nums">{counts[key]}</strong><span className="text-xs text-muted">{title}</span></div>)}</div>
  {current?(focused?<div className="space-y-3">{card(current)}<div className="flex items-center justify-between gap-3 text-sm"><button className="min-h-11 rounded-lg border border-line px-4 disabled:opacity-40" disabled={index<=0} onClick={()=>setIndex(x=>Math.max(0,x-1))}>Anterior</button><span className="text-muted">{Math.min(index+1,visible.length)} de {visible.length}</span><button className="min-h-11 rounded-lg border border-line px-4 disabled:opacity-40" disabled={index>=visible.length-1} onClick={()=>setIndex(x=>Math.min(visible.length-1,x+1))}>Próxima</button></div></div>:<div className="grid gap-3 xl:grid-cols-2">{visible.slice(0,limit).map(card)}</div>):<div className="rounded-2xl border border-line bg-surface p-6"><p className="font-semibold">Nenhum alerta exigindo atenção adicional nesta visualização.</p><p className="mt-1 text-sm text-muted">Isso não significa que os chamados estejam concluídos. Continue acompanhando os chamados no JOMA.</p>{dismissed.length>0&&<button onClick={()=>setDismissed([])} className="mt-3 text-sm font-semibold text-accent">Restaurar alertas ocultos</button>}</div>}
  {!focused&&visible.length>limit&&<button type="button" onClick={()=>setLimit(x=>x+8)} className="min-h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm font-semibold">Mostrar mais alertas ({visible.length-limit} restantes)</button>}
  {dismissed.length>0&&visible.length>0&&<button onClick={()=>{setDismissed([]);setIndex(0)}} className="text-sm text-muted underline">Restaurar {dismissed.length} alerta(s) oculto(s) nesta sessão</button>}
  <p className="text-xs text-muted">Alertas operacionais não são diagnósticos de IA. Para investigação contextual, use o Gemini no chamado. Ocultar não altera os dados.</p>
 </section>
}
