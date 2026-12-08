import {AlertTriangle,ArrowRight,CheckCircle2,Info,ShieldAlert,Sparkles} from 'lucide-react'
import {type Analysis,LEAD_DAYS_REQUIRED} from '@/lib/intelligence'
import {fmt} from '@/lib/tickets'

export function IntelligenceSummary({analysis:a,compact=false}:{analysis:Analysis;compact?:boolean}){
  const top=a.findings[0]
  const uncertain=!a.needDate && a.level==='ok'
  const level=uncertain?'info':a.level
  const Icon=level==='critical'?ShieldAlert:level==='warning'?AlertTriangle:level==='info'?Info:CheckCircle2
  const label=level==='critical'?'Requer ação':level==='warning'?'Acompanhar':level==='info'?'Prazo não confirmado':'Sem risco identificado'
  return <div className={`joma-insight joma-insight-${level}`}>
    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
      <Sparkles size={13} aria-hidden/><span>Inteligência JOMA</span>
      <span className="joma-insight-badge ml-auto"><Icon size={13} aria-hidden/>{label}</span>
    </div>
    <p className="mt-2 text-sm font-semibold leading-snug">{a.headline}</p>
    {top&&<p className="mt-1 text-xs leading-relaxed text-text">{top.message}</p>}
    {(a.needDate||a.etaDate)&&<div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
      {a.needDate&&<span className="joma-date-chip" title={a.needSource}>Necessidade <strong>{fmt(a.needDate)} {a.needTime??''}</strong></span>}
      {a.etaDate&&<span className="joma-date-chip" title={a.etaSource}>Previsão <strong>{fmt(a.etaDate)}</strong></span>}
      {a.leadPolicy&&a.leadDays!==null&&<span className="joma-date-chip">Antecedência <strong>{a.leadDays} d</strong>{a.leadDays<LEAD_DAYS_REQUIRED&&<> / mínimo {LEAD_DAYS_REQUIRED} d</>}</span>}
    </div>}
    {top?.action&&<div className="mt-2 flex gap-1.5 text-xs leading-relaxed text-text"><ArrowRight size={14} className="mt-0.5 shrink-0" aria-hidden/><p><strong>O que fazer:</strong> {top.action}</p></div>}
    {a.findings[1]&&a.findings[1].level!=='ok'&&a.findings[1].level!=='info'&&<p className="mt-2 text-xs leading-relaxed text-text"><strong>Também:</strong> {a.findings[1].title}.</p>}
    {!compact&&a.findings.length>2&&<p className="mt-2 text-[11px] text-muted">+ {a.findings.length-2} observação(ões) na análise completa</p>}
  </div>
}

export function IntelligenceDetails({analysis:a}:{analysis:Analysis}){
  return <section className="space-y-2">
    <h3 className="text-sm font-semibold">Análise completa do JOMA</h3>
    {(a.needSource||a.etaSource)&&<p className="text-xs text-muted">{a.needSource&&`Necessidade: ${a.needSource}. `}{a.etaSource&&`Previsão: ${a.etaSource}.`}</p>}
    {a.domain&&<p className="text-xs font-semibold text-muted">Natureza: {a.domain}</p>}{a.evidence&&<p className="rounded-lg bg-surface2 p-2 text-xs text-muted">Trecho interpretado: “{a.evidence}” · confirme se representa a janela real.</p>}
    {a.findings.map((f,i)=><div key={i} className={`joma-insight joma-insight-${f.level}`}><p className="text-xs font-semibold">{f.title}</p><p className="mt-1 text-xs leading-relaxed text-text">{f.message}</p>{f.action&&<p className="mt-1 text-xs leading-relaxed text-text"><strong>Próxima providência:</strong> {f.action}</p>}</div>)}
    <p className="text-[11px] text-muted">Análise automática do texto e das datas; confirme interpretações com o solicitante. Não altera o chamado automaticamente.</p>
  </section>
}
