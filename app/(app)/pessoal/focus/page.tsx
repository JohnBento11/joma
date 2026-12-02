import {createClient} from '@/lib/supabase/server'
import Focus from '@/components/focus'
import {todayStr,addDays} from '@/lib/tickets'
import {dayOf,fmtDur} from '@/lib/dates'
type S={id:string;kind:string;activity:string|null;mode:string;started_at:string;seconds:number;completed:boolean;ended_at:string|null}
const KIND:Record<string,string>={estudo:'Estudo',trabalho:'Trabalho',pessoal:'Pessoal'}
export default async function FocusPage(){
  const sb=await createClient();const today=todayStr()
  const {data}=await sb.from('focus_sessions').select('id,kind,activity,mode,started_at,seconds,completed,ended_at').gte('started_at',addDays(today,-30)+'T00:00:00-03:00').order('started_at',{ascending:false}).limit(300)
  const {data:g}=await sb.from('goals').select('id,name').eq('status','ativa').order('name')
  const {data:s}=await sb.from('subjects').select('id,name').order('name')
  const ses=(data??[]) as unknown as S[]
  const sum=(f:(x:S)=>boolean)=>ses.filter(f).reduce((a,x)=>a+x.seconds,0)
  const wk=addDays(today,-6)
  return <div className="space-y-5"><h1 className="text-2xl font-semibold tracking-tight">Focus Engine</h1>
    <Focus goals={(g??[]) as unknown as {id:string;name:string}[]} subjects={(s??[]) as unknown as {id:string;name:string}[]}/>
    <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
      {([['Hoje',sum(x=>dayOf(x.started_at)===today)],['Últimos 7 dias',sum(x=>dayOf(x.started_at)>=wk)],['Últimos 30 dias',sum(()=>true)]] as [string,number][]).map(([l,v])=><div key={l} className="rounded-xl border border-line bg-surface p-4"><p className="text-3xl font-semibold">{fmtDur(v)}</p><p className="text-sm text-muted">{l}</p></div>)}</div>
    <section className="rounded-xl border border-line bg-surface p-4"><h2 className="mb-2 text-sm font-semibold">Histórico</h2>
      {ses.length===0?<p className="text-sm text-muted">Nenhuma sessão ainda.</p>:<ul className="divide-y divide-line">{ses.slice(0,20).map(x=><li key={x.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-sm"><span className="min-w-40 flex-1">{x.activity||'Sessão de foco'}</span><span className="text-xs text-muted">{KIND[x.kind]}</span><span className="text-xs text-muted">{dayOf(x.started_at).split('-').reverse().slice(0,2).join('/')}</span><span>{fmtDur(x.seconds)}</span>{!x.ended_at&&<span className="text-xs text-muted">(não encerrada)</span>}</li>)}</ul>}</section></div>
}
