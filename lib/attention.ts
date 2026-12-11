import type {Analysis,TicketLike} from '@/lib/intelligence'

export type AttentionPriority='immediate'|'anticipated'|'review'
export type AttentionItem={
 id:string
 ticketId:string
 ticketNumber:number
 title:string
 priority:AttentionPriority
 reason:string
 evidence:string|null
 nextAction:string
 confidence:'contextual'|'requires-confirmation'
}

type Row=TicketLike&{id:string;number:number}
const evidenceOf=(a:Analysis)=>a.evidence?.trim()||a.needSource?.trim()||a.etaSource?.trim()||a.triage?.alert?.trim()||null
/** A deterministic attention projection of the existing, auditable analysis.
 * No external model, new storage, or invented confidence percentages.
 */
export function buildAttentionItems(rows:{t:Row;a:Analysis}[]):AttentionItem[]{
 return rows.filter(({a})=>a.level!=='ok').map(({t,a})=>{
  const priority:AttentionPriority=a.level==='critical'?'immediate':a.level==='warning'?'anticipated':'review'
  const first=a.findings.find(f=>f.level==='critical'||f.level==='warning')??a.findings[0]
  const evidence=evidenceOf(a)
  return {
   id:t.id+':'+priority,
   ticketId:t.id,
   ticketNumber:t.number,
   title:t.title,
   priority,
   reason:first?.message||a.headline||'Há informações que precisam ser verificadas.',
   evidence,
   nextAction:first?.action||a.triage?.nextAction||'Verifique o contexto original antes de agir.',
   confidence:evidence?'contextual':'requires-confirmation',
  }
 }).sort((a,b)=>({immediate:0,anticipated:1,review:2}[a.priority]-{immediate:0,anticipated:1,review:2}[b.priority])||a.ticketNumber-b.ticketNumber)
}
