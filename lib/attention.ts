import type {Analysis,TicketLike} from '@/lib/intelligence'

export type AttentionPriority='immediate'|'anticipated'|'review'
export type AttentionEvidence={source:string;excerpt:string}
export type AttentionItem={
 id:string
 ticketId:string
 ticketNumber:number
 title:string
 priority:AttentionPriority
 reason:string
 evidence:AttentionEvidence|null
 nextAction:string
 confidence:'source-identified'|'requires-confirmation'
}

/** A source is evidence only if the excerpt actually occurs in the supplied ticket data.
 * Existing engine summaries and generated recommendations are never presented as quotations.
 */
function sourceEvidence(t:TicketLike,a:Analysis):AttentionEvidence|null {
 const comments=[...(t.comments??[])].sort((x,y)=>y.created_at.localeCompare(x.created_at))
 const sources=[
  ...comments.map(c=>({source:'Comentário · '+c.created_at,body:c.body})),
  {source:'Descrição',body:t.description??''},
  ...(['impact','dependencies','notes','attention','next_action','title'] as const).map(k=>({source:k,body:t[k]??''}))
 ]
 const hint=a.evidence?.trim()
 if(hint){
  const normalized=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim()
  for(const candidate of sources){
   const plain=normalized(candidate.body)
   const words=normalized(hint).split(' ').filter(w=>w.length>3)
   if(words.length>=3&&words.slice(0,Math.min(4,words.length)).every(w=>plain.includes(w)))
    return {source:candidate.source,excerpt:candidate.body.trim().slice(0,240)}
  }
 }
 if(a.needSource?.startsWith('Comentário')){
  const date=a.needSource.match(/\d{2}\/\d{2}\/\d{4}/)?.[0]
  const found=comments.find(c=>date&&new Date(c.created_at).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'})===date)
  if(found)return {source:'Comentário · '+found.created_at,excerpt:found.body.trim().slice(0,240)}
 }
 if(a.needSource==='Descrição do chamado'&&t.description?.trim())
  return {source:'Descrição',excerpt:t.description.trim().slice(0,240)}
 return null
}

type Row=TicketLike&{id:string;number:number}
const rank:Record<AttentionPriority,number>={immediate:0,anticipated:1,review:2}
/** Read-only projection: no new database, no model calls, no invented certainty. */
export function buildAttentionItems(rows:{t:Row;a:Analysis}[]):AttentionItem[]{
 return rows.filter(({a})=>a.level!=='ok'||a.triage?.classification==='Prazo não confirmado').map(({t,a})=>{
  const priority:AttentionPriority=a.level==='critical'?'immediate':a.level==='warning'?'anticipated':'review'
  const first=a.findings.find(f=>f.level==='critical'||f.level==='warning')??a.findings[0]
  const evidence=sourceEvidence(t,a)
  return {
   id:t.id+':'+(first?.title??a.triage?.classification??priority),
   ticketId:t.id,
   ticketNumber:t.number,
   title:t.title,
   priority,
   reason:first?.message||a.headline||'Há informações que precisam ser verificadas.',
   evidence,
   nextAction:first?.action||a.triage?.nextAction||'Verifique o contexto original antes de agir.',
   confidence:(evidence?'source-identified':'requires-confirmation') as AttentionItem['confidence'],
  }
 }).sort((a,b)=>rank[a.priority]-rank[b.priority]||a.ticketNumber-b.ticketNumber)
}
