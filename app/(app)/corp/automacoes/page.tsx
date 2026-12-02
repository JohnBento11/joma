import {createClient} from '@/lib/supabase/server'
import Erro from '@/components/erro'
import {inp,F} from '@/components/ticket-card'
import {createRule,updateRule,toggleRule,deleteRule,seedRules,runNow} from '@/lib/automation-actions'
import {TRIG,ACT,sentence,type Rule} from '@/lib/automation-types'
import {PRIO} from '@/lib/tickets'
const Fields=({r}:{r?:Rule})=><>
  <F l="Quando"><select name="trigger_kind" defaultValue={r?.trigger_kind??'ticket_due_within'} className={inp}>{Object.entries(TRIG).map(([k,v])=><option key={k} value={k}>{v.l(null).replace(/ \d+ /,' N ')}</option>)}</select></F>
  <F l="Valor N (horas ou dias)"><input type="number" min="1" name="trigger_value" defaultValue={r?.trigger_value??''} placeholder="24" className={inp}/></F>
  <F l="Então"><select name="action_kind" defaultValue={r?.action_kind??'mark_urgent'} className={inp}>{Object.entries(ACT).map(([k,v])=><option key={k} value={k}>{v(null).replace('alta','…')}</option>)}</select></F>
  <F l="Prioridade (só para “mudar a prioridade”)"><select name="action_value" defaultValue={r?.action_value??'alta'} className={inp}>{Object.entries(PRIO).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F></>
export default async function Auto({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
  const sp=await searchParams;const sb=await createClient()
  const {data}=await sb.from('automation_rules').select('id,name,trigger_kind,trigger_value,action_kind,action_value,active,hits,last_run_at').order('created_at')
  const rules=(data??[]) as unknown as Rule[]
  return <div className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-semibold tracking-tight">Automações</h1>
    <form action={runNow}><button className="rounded-lg border border-line px-4 py-2 text-sm">Executar agora</button></form></div>
    <Erro msg={sp.erro}/>{sp.ok!==undefined&&<p className="rounded-lg border border-line bg-surface px-4 py-3 text-sm">{Number(sp.ok)} chamado(s) atualizado(s) pelas regras.</p>}
    <p className="text-sm text-muted">As regras rodam sempre que alguém abre Chamados ou Prazos, ou ao tocar em “Executar agora”. Cada alteração aparece no histórico do chamado como “automação”.</p>
    <details className="rounded-xl border border-line bg-surface"><summary className="cursor-pointer p-4 text-sm font-medium">Nova regra</summary>
      <form action={createRule} className="grid gap-3 border-t border-line p-4 sm:grid-cols-2 xl:grid-cols-4"><Fields/>
        <div className="sm:col-span-2 xl:col-span-3"><F l="Nome (opcional)"><input name="name" className={inp}/></F></div><button className="rounded-lg bg-accent py-2 text-sm font-semibold text-bg xl:self-end">Criar regra</button></form></details>
    {rules.length===0&&<div className="rounded-xl border border-line bg-surface p-6 text-sm text-muted"><p>Nenhuma regra ainda.</p><form action={seedRules} className="mt-3"><button className="rounded-lg bg-accent px-4 py-2 font-semibold text-bg">Criar regras sugeridas</button></form><p className="mt-2 text-xs">Cria: 24 h antes do vencimento → urgente; 3 dias sem atualização → sugerir revisão.</p></div>}
    <div className="grid gap-3 xl:grid-cols-2">{rules.map(r=><details key={r.id} className={`rounded-xl border border-line bg-surface ${r.active?'':'opacity-60'}`}><summary className="cursor-pointer list-none p-4 [&::-webkit-details-marker]:hidden">
      <p className="text-sm"><b>Quando</b> {sentence(r).replace(' → ',' · ')}</p><p className="mt-1 text-xs text-muted">{r.active?'Ativa':'Desativada'} · {r.hits} alteração(ões){r.last_run_at?` · última execução ${new Date(r.last_run_at).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}`:''}</p></summary>
      <div className="space-y-3 border-t border-line p-4"><form action={updateRule.bind(null,r.id)} className="grid gap-2"><Fields r={r}/><F l="Nome"><input name="name" defaultValue={r.name} className={inp}/></F><button className="rounded-lg bg-accent py-2 text-sm font-semibold text-bg">Salvar regra</button></form>
        <div className="flex flex-wrap gap-2"><form action={toggleRule.bind(null,r.id,!r.active)}><button className="rounded-lg border border-line px-4 py-2 text-sm">{r.active?'Desativar':'Ativar'}</button></form></div>
        <details className="text-xs text-muted"><summary className="cursor-pointer">Excluir regra</summary><form action={deleteRule.bind(null,r.id)} className="mt-2"><button className="rounded-lg border border-red-500/40 px-3 py-1.5 text-red-300">Confirmar exclusão</button></form></details></div></details>)}</div></div>
}
