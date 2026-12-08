import {createClient} from '@/lib/supabase/server'
import Erro from '@/components/erro'
import DeleteButton from '@/components/delete-button'
import {inp,F} from '@/components/form-fields'
import {createHabit,toggleHabit,archiveHabit,deleteHabit} from '@/lib/plan-actions'
import {todayStr,addDays} from '@/lib/tickets'
type H={id:string;name:string;target_per_week:number}
const WD=['dom','seg','ter','qua','qui','sex','sáb']
export default async function Habitos({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
  const sp=await searchParams;const sb=await createClient();const today=todayStr()
  const {data:h}=await sb.from('habits').select('id,name,target_per_week').eq('archived',false).order('created_at')
  const {data:l}=await sb.from('habit_logs').select('habit_id,day').gte('day',addDays(today,-120))
  const habits=(h??[]) as unknown as H[],logs=(l??[]) as unknown as {habit_id:string;day:string}[]
  const days=Array.from({length:7},(_,i)=>addDays(today,i-6))
  return <div className="space-y-5"><h1 className="text-2xl font-semibold tracking-tight">Hábitos</h1><Erro msg={sp.erro}/>
    <form action={createHabit} className="flex flex-wrap items-end gap-3 rounded-xl border border-line bg-surface p-4">
      <div className="min-w-48 flex-1"><F l="Novo hábito *"><input name="name" required placeholder="Ex.: ler 20 minutos" className={inp}/></F></div>
      <F l="Dias por semana"><input type="number" name="target" min="1" max="7" defaultValue="7" className={inp+' w-28'}/></F>
      <button className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-bg">Adicionar</button></form>
    {habits.length===0&&<p className="rounded-xl border border-line bg-surface p-6 text-sm text-muted">Nenhum hábito ainda.</p>}
    <div className="grid gap-4 xl:grid-cols-2">{habits.map(x=>{const set=new Set(logs.filter(y=>y.habit_id===x.id).map(y=>y.day))
      let streak=0,c=set.has(today)?today:addDays(today,-1);while(set.has(c)){streak++;c=addDays(c,-1)}
      const wk=days.filter(d=>set.has(d)).length
      return <section key={x.id} className="rounded-xl border border-line bg-surface p-4"><div className="mb-3 flex items-start justify-between gap-3"><div><p className="font-medium">{x.name}</p>
        <p className="text-xs text-muted">Semana: {wk}/{x.target_per_week} · sequência: {streak} dia(s)</p></div>
        <div className="flex items-center gap-2"><form action={archiveHabit.bind(null,x.id)}><button className="text-xs text-muted hover:text-text">Arquivar</button></form><DeleteButton id={x.id} label="hábito" action={deleteHabit}/></div></div>
        <div className="grid grid-cols-7 gap-1.5">{days.map(d=>{const on=set.has(d);return <form key={d} action={toggleHabit.bind(null,x.id,d,on)}><button aria-label={`${d} ${on?'feito':'não feito'}`} className={`flex w-full flex-col items-center gap-1 rounded-lg border py-2 text-[11px] transition active:scale-95 ${on?'border-accent bg-accent text-bg':'border-line text-muted'} ${d===today?'ring-1 ring-muted':''}`}><span>{WD[new Date(d+'T12:00:00Z').getUTCDay()]}</span><span className="text-sm font-semibold">{d.slice(8)}</span></button></form>})}</div></section>})}</div></div>
}
