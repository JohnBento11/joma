import Link from 'next/link'
import {AlertTriangle,ArrowRight,CheckCircle2,Info,ShieldAlert,Sparkles} from 'lucide-react'
import {type Analysis,LEAD_DAYS_REQUIRED,riskKey} from '@/lib/intelligence'
import {fmt} from '@/lib/tickets'

export function IntelligenceSummary({analysis:a,compact=false}:{analysis:Analysis;compact?:boolean}){
  const top=a.findings[0]
  const level=riskKey(a)
  const Icon=level==='critical'?ShieldAlert:level==='warning'?AlertTriangle:level==='info'?Info:CheckCircle2
  const label=a.triage?.classification??(level==='critical'?'Requer ação':level==='warning'?'Acompanhar':level==='info'?'Prazo não confirmado':'Sem alerta identificado')
  return <div className={`joma-insight joma-insight-${level}`}>
    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
      <Sparkles size={13} aria-hidden/><span>Classificação de inteligência</span>
      <span className="joma-insight-badge ml-auto"><Icon size={13} aria-hidden/>{label}</span>
    </div>
    <p className="mt-2 text-xs leading-relaxed text-text"><strong>Resumo do cenário:</strong> {a.triage?.summary??top?.message??a.headline}</p>
    {a.triage&&<><p className="mt-2 text-xs leading-relaxed text-text"><strong>Correlação na fila:</strong> {a.triage.correlation}</p>{a.triage.relations.length>0&&<div className="mt-1 flex flex-wrap gap-2">{a.triage.relations.map(r=><Link key={r.id} href={`/corp/chamados?ticket=${encodeURIComponent(r.id)}#chamado-${r.id}`} title={r.reason} className="rounded-md border border-line px-2 py-1 text-xs font-semibold text-accent">Ver #{r.number} ↗</Link>)}</div>}<p className="mt-2 text-xs leading-relaxed text-text"><strong>Alerta:</strong> {a.triage.alert}</p></>}
    {(a.needDate||a.etaDate)&&<div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
      {a.needDate&&<span className="joma-date-chip" title={a.needSource}>Necessidade <strong>{fmt(a.needDate)} {a.needTime??''}</strong></span>}
      {a.etaDate&&<span className="joma-date-chip" title={a.etaSource}>Previsão <strong>{fmt(a.etaDate)}</strong></span>}
      {a.leadPolicy&&a.leadDays!==null&&<span className="joma-date-chip">Antecedência <strong>{a.leadDays} d</strong>{a.leadDays<LEAD_DAYS_REQUIRED&&<> / mínimo {LEAD_DAYS_REQUIRED} d</>}</span>}
    </div>}
    {(a.triage?.nextAction||top?.action)&&<div className="mt-2 flex gap-1.5 text-xs leading-relaxed text-text"><ArrowRight size={14} className="mt-0.5 shrink-0" aria-hidden/><p><strong>Próxima ação:</strong> {a.triage?.nextAction??top?.action}</p></div>}
    {a.factors?.find(f=>f.kind==='workflow'&&f.label==='Movimentação')&&<p className="mt-2 text-xs leading-relaxed text-muted"><strong>Movimentação:</strong> {a.factors.find(f=>f.kind==='workflow'&&f.label==='Movimentação')?.detail}</p>}
    {a.findings[1]&&a.findings[1].level!=='ok'&&a.findings[1].level!=='info'&&<p className="mt-2 text-xs leading-relaxed text-text"><strong>Também:</strong> {a.findings[1].title}.</p>}
    {!compact&&a.findings.length>2&&<p className="mt-2 text-[11px] text-muted">+ {a.findings.length-2} observação(ões) na análise completa</p>}
  </div>
}

export function IntelligenceDetails({analysis:a}:{analysis:Analysis}){
  return <section className="space-y-2">
    <h3 className="text-sm font-semibold">Análise completa do JOMA</h3>
    {(a.needSource||a.etaSource)&&<p className="text-xs text-muted">{a.needSource&&`Necessidade: ${a.needSource}. `}{a.etaSource&&`Previsão: ${a.etaSource}.`}</p>}
    {a.domain&&<p className="text-xs font-semibold text-muted">Natureza: {a.domain}</p>}{a.evidence&&<p className="rounded-lg bg-surface2 p-2 text-xs text-muted">Trecho interpretado: “{a.evidence}” · confirme se representa a janela real.</p>}
    {!!a.factors?.length&&<div className="rounded-lg bg-surface2 p-3"><h4 className="text-xs font-semibold">Fatores considerados</h4><dl className="mt-2 grid gap-2 sm:grid-cols-2">{a.factors.map((f,i)=><div key={i}><dt className="text-xs font-semibold text-muted">{f.label}</dt><dd className="text-xs leading-relaxed">{f.detail}</dd></div>)}</dl></div>}
    {!!a.triage?.relations.length&&<div className="rounded-lg bg-surface2 p-3 text-xs"><strong>Chamados possivelmente relacionados</strong><ul className="mt-2 space-y-2">{a.triage.relations.map(r=><li key={r.id}><Link href={`/corp/chamados?ticket=${encodeURIComponent(r.id)}#chamado-${r.id}`} className="font-semibold text-accent">#{r.number} · {r.type==='duplicate'?'Possível duplicidade':'Possível impacto compartilhado'}</Link><p className="text-muted">{r.reason}.</p></li>)}</ul></div>}
    {a.findings.map((f,i)=><div key={i} className={`joma-insight joma-insight-${f.level}`}><p className="text-xs font-semibold">{f.title}</p><p className="mt-1 text-xs leading-relaxed text-text">{f.message}</p>{f.action&&<p className="mt-1 text-xs leading-relaxed text-text"><strong>Próxima providência:</strong> {f.action}</p>}</div>)}
    <p className="text-[11px] text-muted">Triagem contextual por regras e evidências; correlações são hipóteses, não causas confirmadas. Não altera chamados automaticamente.</p>
  </section>
}
