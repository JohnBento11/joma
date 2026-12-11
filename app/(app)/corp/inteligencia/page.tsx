import Link from 'next/link'
import GeminiTicketAnalysis from '@/components/gemini-ticket-analysis'
import {enterpriseContext,enterpriseTickets} from '@/lib/enterprise-server'
import {analyzeTicketQueue,riskKey,riskRank} from '@/lib/intelligence'
import {todayStr} from '@/lib/tickets'
import {IntelligenceDetails,IntelligenceSummary} from '@/components/ticket-intelligence'
import {EnterpriseHeader,Metric,Unavailable} from '@/components/enterprise-ui'
export default async function Page({searchParams}:{searchParams:Promise<{risk?:string;page?:string}>}){
 const ctx=await enterpriseContext();if(!ctx)return <Unavailable/>
 const {rows,error}=await enterpriseTickets(ctx,true);if(error)return <Unavailable message="Falha ao consultar chamados. Nenhum diagnóstico parcial foi apresentado."/>
 const sp=await searchParams;const queue=analyzeTicketQueue(rows,todayStr())
 const all=rows.map(t=>({t,a:queue.get(t.id)!})).sort((a,b)=>riskRank(a.a)-riskRank(b.a))
 const keys=['critical','warning','info','ok'];const labels=['Requer ação','Acompanhar','Prazo não confirmado','Sem alerta']
 const filter=keys.includes(sp.risk??'')?sp.risk:''
 const filtered=all.filter(x=>!filter||riskKey(x.a)===filter)
 const pages=Math.max(1,Math.ceil(filtered.length/20));const page=Math.max(1,Math.min(pages,Number.parseInt(sp.page??'1')||1))
 return <div className="space-y-5"><EnterpriseHeader title="Central de inteligência" subtitle="Diagnósticos explicáveis, evidências e ações preventivas."/><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{keys.map((key,i)=><Link key={key} href={'?risk='+key}><Metric label={labels[i]} value={all.filter(x=>riskKey(x.a)===key).length}/></Link>)}</div><p className="rounded-lg bg-surface2 p-3 text-sm text-muted">Motor contextual por regras; não confirma causas nem executa decisões automaticamente. Valide as evidências antes de agir. <Link href="/corp/inteligencia" className="text-accent">Todos os diagnósticos</Link></p>
 {filtered.slice((page-1)*20,page*20).map(({t,a})=><article key={t.id} className="rounded-xl border border-line bg-surface p-4"><Link href={'/corp/chamados?ticket='+t.id} className="font-semibold hover:text-accent">#{t.number} · {t.title}</Link><div className="mt-2"><IntelligenceSummary analysis={a} compact/></div><details className="joma-subblock mt-3"><summary>Investigação profunda com Gemini</summary><div className="mt-3"><GeminiTicketAnalysis ticketId={t.id}/></div></details><details className="joma-subblock mt-3"><summary>Justificativa e evidências</summary><IntelligenceDetails analysis={a}/></details></article>)}
 {!filtered.length&&<p className="text-sm text-muted">Nenhum chamado nesta classificação.</p>}<nav className="flex justify-between text-sm">{page>1?<Link href={'?risk='+filter+'&page='+(page-1)}>Anterior</Link>:<span/>}<span>Página {page} de {pages}</span>{page<pages?<Link href={'?risk='+filter+'&page='+(page+1)}>Próxima</Link>:<span/>}</nav></div>
}
