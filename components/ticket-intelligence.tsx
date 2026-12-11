import Link from 'next/link'
import {AlertTriangle,ArrowRight,CheckCircle2,Info,ShieldAlert,Sparkles} from 'lucide-react'
import {type Analysis,LEAD_DAYS_REQUIRED,riskKey} from '@/lib/intelligence'
import {fmt} from '@/lib/tickets'
import {practicalGuide} from '@/lib/practical-guide'
import type {TicketLike} from '@/lib/intelligence'

export function IntelligenceSummary({analysis:a,compact=false,ticket}:{analysis:Analysis;compact?:boolean;ticket?:TicketLike}){
  const guide=ticket?practicalGuide(ticket,a):null
  const top=a.findings[0]
  const level=riskKey(a)
  const Icon=level==='critical'?ShieldAlert:level==='warning'?AlertTriangle:level==='info'?Info:CheckCircle2
  const label=a.triage?.classification??(level==='critical'?'Requer ação':level==='warning'?'Acompanhar':level==='info'?'Prazo não confirmado':'Sem alerta identificado')
  if(compact){
    const actionable=level==='critical'||level==='warning'||level==='info'
    const extra=a.findings.find(f=>f!==top&&f.level==='critical')
    return <div className={`joma-scan joma-scan-${level}`}>
      <div className="joma-scan-label"><Icon size={14} aria-hidden/><span>{label}</span></div>
      {guide&&<div className="mt-3 rounded-xl border border-line bg-surface2 p-3"><strong className="text-sm">O que fazer na prática</strong><p className="mt-1 text-sm font-medium">{guide.title}</p><ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">{guide.steps.slice(0,3).map((step,i)=><li key={i}>{step}</li>)}</ol><p className="mt-2 text-xs text-muted">Abra os detalhes para ver todos os passos e como interpretar os resultados.</p></div>}
      {actionable&&<><p className="joma-scan-title">{a.headline}</p><p className="joma-scan-copy">{top?.message??a.triage?.summary}</p>
        {extra&&top?.level!=='critical'&&<p className="joma-scan-extra">{extra.title}</p>}
        {(a.triage?.nextAction||top?.action)&&<div className="joma-scan-action"><ArrowRight size={14} aria-hidden/><p><strong>Próxima ação</strong> · {a.triage?.nextAction??top?.action}</p></div>}
      </>}
      {!!a.triage?.relations.length&&<div className="joma-scan-related"><span>Relacionado:</span>{a.triage.relations.map(r=><Link key={r.id} href={`/corp/chamados?ticket=${encodeURIComponent(r.id)}#chamado-${r.id}`} title={r.reason} className="joma-link font-semibold">#{r.number} ↗</Link>)}</div>}
    </div>
  }
  return <div className={`joma-insight joma-insight-${level}`}>
    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
      <Sparkles size={13} aria-hidden/><span>Classificação de inteligência</span>
      <span className="joma-insight-badge ml-auto"><Icon size={13} aria-hidden/>{label}</span>
    </div>
    {guide&&<div className="mt-3 rounded-xl border border-line bg-surface2 p-3"><h3 className="text-sm font-semibold">O que fazer na prática</h3><p className="mt-1 text-sm font-medium">{guide.title}</p><ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">{guide.steps.map((step,i)=><li key={i}>{step}</li>)}</ol><details className="mt-3"><summary className="cursor-pointer text-sm font-semibold">Contexto considerado e interpretação</summary><div className="mt-2 space-y-1 text-xs text-muted">{guide.basis.map((fact,i)=><p key={i}>{fact}</p>)}</div><ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{guide.interpretation.map((item,i)=><li key={i}>{item}</li>)}</ul><p className="mt-2 text-sm"><strong>Se precisar encaminhar:</strong> {guide.handoff}</p></details><p className="mt-2 text-xs text-muted">Orientações derivadas dos achados e do histórico disponível; ainda não são interpretação livre por IA generativa. Não são testes executados. Siga os procedimentos da empresa.</p></div>}
    <details className="mt-3"><summary className="cursor-pointer text-xs font-semibold text-muted">Ver análise técnica</summary><p className="mt-2 text-xs leading-relaxed text-text"><strong>Resumo do cenário:</strong> {a.triage?.summary??top?.message??a.headline}</p>
    {a.triage&&<>{a.triage.relations.length>0&&<div className="mt-1 flex flex-wrap gap-2">{a.triage.relations.map(r=><Link key={r.id} href={`/corp/chamados?ticket=${encodeURIComponent(r.id)}#chamado-${r.id}`} title={r.reason} className="rounded-md border border-line px-2 py-1 text-xs font-semibold text-accent">Ver #{r.number} ↗</Link>)}</div>}<p className="mt-2 text-xs leading-relaxed text-text"><strong>Alerta:</strong> {a.triage.alert}</p></>}
    {(a.needDate||a.etaDate)&&<div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
      {a.needDate&&<span className="joma-date-chip" title={a.needSource}>Necessidade <strong>{fmt(a.needDate)} {a.needTime??''}</strong></span>}
      {a.etaDate&&<span className="joma-date-chip" title={a.etaSource}>Previsão <strong>{fmt(a.etaDate)}</strong></span>}
      {a.leadPolicy&&a.leadDays!==null&&<span className="joma-date-chip">Antecedência <strong>{a.leadDays} d</strong>{a.leadDays<LEAD_DAYS_REQUIRED&&<> / mínimo {LEAD_DAYS_REQUIRED} d</>}</span>}
    </div>}
    {(a.triage?.nextAction||top?.action)&&<div className="mt-2 flex gap-1.5 text-xs leading-relaxed text-text"><ArrowRight size={14} className="mt-0.5 shrink-0" aria-hidden/><p><strong>Próxima ação:</strong> {a.triage?.nextAction??top?.action}</p></div>}
    {a.factors?.find(f=>f.kind==='workflow'&&f.label==='Movimentação')&&<p className="mt-2 text-xs leading-relaxed text-muted"><strong>Movimentação:</strong> {a.factors.find(f=>f.kind==='workflow'&&f.label==='Movimentação')?.detail}</p>}
    {a.findings[1]&&a.findings[1].level!=='ok'&&a.findings[1].level!=='info'&&<p className="mt-2 text-xs leading-relaxed text-text"><strong>Também:</strong> {a.findings[1].title}.</p>}
    </details>
    {!compact&&a.findings.length>2&&<p className="mt-2 text-[11px] text-muted">+ {a.findings.length-2} observação(ões) na análise completa</p>}
  </div>
}

export function IntelligenceDetails({analysis:a,demo=false,ticket}:{analysis:Analysis;demo?:boolean;ticket?:TicketLike}){
  return <section className="space-y-2">
    <IntelligenceSummary analysis={demo?{...a,triage:a.triage?{...a.triage,relations:[]}:undefined}:a} ticket={ticket}/>
    {(a.needSource||a.etaSource)&&<p className="text-xs text-muted">{a.needSource&&`Necessidade: ${a.needSource}. `}{a.etaSource&&`Previsão: ${a.etaSource}.`}</p>}
    {a.domain&&<p className="text-xs font-semibold text-muted">Natureza: {a.domain}</p>}{a.evidence&&<p className="rounded-lg bg-surface2 p-2 text-xs text-muted">Trecho interpretado: “{a.evidence}” · confirme se representa a janela real.</p>}
    {!!a.factors?.length&&<details className="joma-subblock"><summary>Fatores considerados ({a.factors.length})</summary><dl className="mt-2 grid gap-2 sm:grid-cols-2">{a.factors.map((f,i)=><div key={i}><dt className="text-xs font-semibold text-muted">{f.label}</dt><dd className="text-xs leading-relaxed">{f.detail}</dd></div>)}</dl></details>}
    {!demo&&!!a.triage?.relations.length&&<div className="rounded-lg bg-surface2 p-3 text-xs"><strong>Chamados possivelmente relacionados</strong><ul className="mt-2 space-y-2">{a.triage.relations.map(r=><li key={r.id}><Link href={`/corp/chamados?ticket=${encodeURIComponent(r.id)}#chamado-${r.id}`} className="font-semibold text-accent">#{r.number} · {r.type==='duplicate'?'Possível duplicidade':'Possível impacto compartilhado'}</Link><p className="text-muted">{r.reason}.</p></li>)}</ul></div>}
    {a.findings.length>1&&<details className="joma-subblock"><summary>Outras observações ({a.findings.length-1})</summary><div className="space-y-2">{a.findings.slice(1).map((f,i)=><div key={i} className={`joma-insight joma-insight-${f.level}`}><p className="text-xs font-semibold">{f.title}</p><p className="mt-1 text-xs leading-relaxed text-text">{f.message}</p>{f.action&&<p className="mt-1 text-xs leading-relaxed text-text"><strong>Próxima providência:</strong> {f.action}</p>}</div>)}</div></details>}
    <p className="text-[11px] text-muted">Triagem contextual por regras e evidências; correlações são hipóteses, não causas confirmadas. Não altera chamados automaticamente.</p>
  </section>
}
