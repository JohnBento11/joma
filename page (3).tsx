import {createClient} from '@/lib/supabase/server'
import {STATUS,CLOSED,todayStr,addDays,fmt,tz} from '@/lib/tickets'
type R={status:string;opened_at:string;resolved_at:string|null;due_date:string|null}
const Bars=({title,rows}:{title:string;rows:{l:string;n:number}[]})=>{const m=Math.max(1,...rows.map(r=>r.n))
  return <section className="rounded-xl border border-line bg-surface p-4"><h2 className="mb-2 text-sm font-semibold">{title}</h2>{rows.map(r=><div key={r.l} className="flex items-center gap-3 py-1 text-sm"><span className="w-36 shrink-0 truncate text-muted">{r.l}</span><div className="h-2 flex-1 rounded bg-surface2"><div className="h-2 rounded bg-accent" style={{width:`${r.n/m*100}%`}}/></div><span className="w-6 text-right">{r.n}</span></div>)}</section>}
const K=({n,l}:{n:string|number;l:string})=><div className="rounded-xl border border-line bg-surface p-4"><p className="text-3xl font-semibold">{n}</p><p className="text-sm text-muted">{l}</p></div>
export default async function Relatorios(){
  const sb=await createClient();const today=todayStr()
  const {data}=await sb.from('tickets').select('status,opened_at,resolved_at,due_date').limit(5000)
  const {data:tk}=await sb.from('tasks').select('status').eq('scope','corp').limit(5000)
  const T=(data??[]) as unknown as R[],K2=(tk??[]) as unknown as {status:string}[]
  const open=T.filter(t=>!CLOSED.includes(t.status)),late=open.filter(t=>t.due_date&&t.due_date<today).length
  const res=T.filter(t=>t.status==='resolvido'&&t.resolved_at)
  const avg=res.length?res.reduce((s,t)=>s+(Date.parse(t.resolved_at!)-Date.parse(t.opened_at)),0)/res.length/36e5:null
  const avgTxt=avg==null?'—':avg<48?`${avg.toFixed(1)} h`:`${(avg/24).toFixed(1)} dias`
  const days=Array.from({length:7},(_,i)=>addDays(today,i-6))
  const perDay=days.map(d=>({l:fmt(d),n:res.filter(t=>new Date(t.resolved_at!).toLocaleDateString('en-CA',{timeZone:tz})===d).length}))
  return <div className="space-y-5"><h1 className="text-2xl font-semibold tracking-tight">Relatórios</h1>
    <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4"><K n={res.length} l="Chamados atendidos"/><K n={open.length} l="Chamados pendentes"/><K n={late} l="Chamados atrasados"/><K n={avgTxt} l="Tempo médio de atendimento"/><K n={K2.filter(t=>t.status==='concluida').length} l="Tarefas concluídas"/></div>
    <div className="grid gap-4 xl:grid-cols-2"><Bars title="Resolvidos nos últimos 7 dias" rows={perDay}/><Bars title="Distribuição por status" rows={Object.entries(STATUS).map(([k,l])=>({l,n:T.filter(t=>t.status===k).length}))}/></div></div>
}
