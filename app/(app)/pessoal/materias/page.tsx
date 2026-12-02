import Link from 'next/link'
import {createClient} from '@/lib/supabase/server'
import Erro from '@/components/erro'
import {inp,F} from '@/components/ticket-card'
import {createSubject} from '@/lib/study-actions'
import {KINDS,type Subject} from '@/lib/study-types'
export default async function Materias({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
  const sp=await searchParams;const sb=await createClient()
  const {data:s}=await sb.from('subjects').select('id,name,kind,description,parent_id').order('name')
  const {data:p}=await sb.from('pages').select('id,subject_id')
  const subs=(s??[]) as unknown as Subject[],pages=(p??[]) as unknown as {id:string;subject_id:string}[]
  const roots=subs.filter(x=>!x.parent_id||!subs.some(y=>y.id===x.parent_id))
  const Card=({s}:{s:Subject})=><Link href={`/pessoal/materias/${s.id}`} className="block rounded-xl border border-line bg-surface p-4 transition hover:border-muted">
    <p className="text-xs text-muted">{KINDS[s.kind]??s.kind}</p><p className="font-medium">{s.name}</p>{s.description&&<p className="mt-1 line-clamp-2 text-sm text-muted">{s.description}</p>}
    <p className="mt-2 text-xs text-muted">{pages.filter(x=>x.subject_id===s.id).length} página(s)</p></Link>
  return <div className="space-y-5"><h1 className="text-2xl font-semibold tracking-tight">Matérias</h1><Erro msg={sp.erro}/>
    <details className="rounded-xl border border-line bg-surface"><summary className="cursor-pointer p-4 text-sm font-medium">Nova matéria, curso ou disciplina</summary>
      <form action={createSubject} className="grid gap-3 border-t border-line p-4 sm:grid-cols-2 xl:grid-cols-4">
        <F l="Nome *"><input name="name" required className={inp}/></F>
        <F l="Tipo"><select name="kind" defaultValue="materia" className={inp}>{Object.entries(KINDS).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>
        <F l="Dentro de (opcional)"><select name="parent_id" className={inp}><option value="">Nenhum</option>{subs.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></F>
        <F l="Descrição"><input name="description" className={inp}/></F>
        <button className="rounded-lg bg-accent py-2 text-sm font-semibold text-bg sm:col-span-2 xl:col-span-4">Criar</button></form></details>
    {subs.length===0&&<p className="rounded-xl border border-line bg-surface p-6 text-sm text-muted">Nada aqui ainda. Crie um curso (ex.: Ciência de Dados) e dentro dele suas matérias.</p>}
    <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{roots.map(r=><div key={r.id} className="space-y-2"><Card s={r}/>
      {subs.filter(c=>c.parent_id===r.id).map(c=><div key={c.id} className="ml-4 border-l border-line pl-3"><Card s={c}/></div>)}</div>)}</div></div>
}
