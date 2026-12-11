import Link from 'next/link'
import GeminiTicketAnalysis from '@/components/gemini-ticket-analysis'
import {enterpriseContext,enterpriseTickets} from '@/lib/enterprise-server'
import {EnterpriseHeader,Unavailable} from '@/components/enterprise-ui'
export default async function Page({searchParams}:{searchParams:Promise<{page?:string}>}){
 const ctx=await enterpriseContext();if(!ctx)return <Unavailable/>
 const {rows,error}=await enterpriseTickets(ctx,false);if(error)return <Unavailable message="Não foi possível carregar os chamados."/>
 const sp=await searchParams
 const all=[...rows].sort((a,b)=>String(b.updated_at??b.opened_at).localeCompare(String(a.updated_at??a.opened_at)))
 const pages=Math.max(1,Math.ceil(all.length/12))
 const page=Math.max(1,Math.min(pages,Number.parseInt(sp.page??'1',10)||1))
 const active=all.filter(t=>!['resolvido','cancelado'].includes(t.status)).length
 return <div className="space-y-5">
  <EnterpriseHeader title="JOMA · Inteligência Gemini" subtitle="Seu copiloto investigativo para cada chamado. Entenda o contexto, descubra riscos implícitos e receba orientações práticas."/>
  <div className="rounded-xl border border-line bg-surface p-4 space-y-2"><p className="font-semibold">Investigação baseada no chamado completo</p><p className="text-sm text-muted">O Gemini lê descrição, histórico, comentários, dependências e datas. Identifica fatos, hipóteses e possíveis problemas nas entrelinhas. Você autoriza cada análise antes de enviar informações ao provedor externo.</p><p className="text-xs text-muted">{all.length} chamados cadastrados · {active} em aberto. Nenhuma ação é executada automaticamente.</p></div>
  {all.slice((page-1)*12,page*12).map(t=><article key={t.id} className="rounded-xl border border-line bg-surface p-4 space-y-3">
   <div className="flex flex-wrap items-center justify-between gap-2"><Link href={'/corp/chamados?ticket='+encodeURIComponent(t.id)} className="font-semibold hover:text-accent">#{t.number} · {t.title}</Link><span className="text-xs text-muted">Status: {t.status}</span></div>
   <GeminiTicketAnalysis ticketId={t.id}/>
  </article>)}
  {!all.length&&<p className="rounded-xl border border-line bg-surface p-5 text-sm text-muted">Nenhum chamado cadastrado. Crie um chamado para começar a investigação com Gemini.</p>}
  <nav className="flex justify-between text-sm">{page>1?<Link href={'?page='+(page-1)}>Anterior</Link>:<span/>}<span>Página {page} de {pages}</span>{page<pages?<Link href={'?page='+(page+1)}>Próxima</Link>:<span/>}</nav>
 </div>
}
