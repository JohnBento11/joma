import Link from 'next/link'
import {createClient} from '@/lib/supabase/server'
type Pg={id:string;title:string;subject_id:string;updated_at:string}
export default async function Caderno(){
  const sb=await createClient()
  const {data:p}=await sb.from('pages').select('id,title,subject_id,updated_at').order('updated_at',{ascending:false}).limit(30)
  const {data:s}=await sb.from('subjects').select('id,name')
  const pgs=(p??[]) as unknown as Pg[];const names=Object.fromEntries(((s??[]) as unknown as {id:string;name:string}[]).map(x=>[x.id,x.name]))
  const link=(x:Pg)=>`/pessoal/materias/${x.subject_id}?p=${x.id}`
  return <div className="space-y-5"><h1 className="text-2xl font-semibold tracking-tight">Meu caderno</h1>
    {pgs[0]?<Link href={link(pgs[0])} className="block rounded-xl border border-line bg-surface p-5 transition hover:border-muted"><p className="text-xs text-muted">Continuar de onde parou</p><p className="text-lg font-medium">{pgs[0].title}</p><p className="text-sm text-muted">{names[pgs[0].subject_id]}</p></Link>
      :<p className="rounded-xl border border-line bg-surface p-6 text-sm text-muted">Nenhuma página ainda. Crie uma matéria e a primeira página dela em <Link href="/pessoal/materias" className="underline">Matérias</Link>.</p>}
    {pgs.length>1&&<section><h2 className="mb-2 text-sm font-semibold">Páginas recentes</h2><ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">{pgs.slice(1).map(x=><li key={x.id}><Link href={link(x)} className="block rounded-lg border border-line bg-surface px-4 py-3 text-sm hover:border-muted"><span className="font-medium">{x.title}</span><span className="block text-xs text-muted">{names[x.subject_id]}</span></Link></li>)}</ul></section>}</div>
}
