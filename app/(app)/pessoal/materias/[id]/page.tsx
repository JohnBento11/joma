import Link from 'next/link'
import {notFound} from 'next/navigation'
import {createClient} from '@/lib/supabase/server'
import Erro from '@/components/erro'
import DeleteButton from '@/components/delete-button'
import Editor from '@/components/editor'
import {inp} from '@/components/ticket-card'
import {createPage,deletePage,deleteSubject} from '@/lib/study-actions'
import {KINDS,type Subject} from '@/lib/study-types'
type Pg={id:string;title:string;content:string;updated_at:string}
export default async function Materia({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<Record<string,string|undefined>>}){
  const {id}=await params;const sp=await searchParams;const sb=await createClient()
  const {data:s}=await sb.from('subjects').select('id,name,kind,description,parent_id').eq('id',id).maybeSingle()
  if(!s)notFound()
  const subj=s as unknown as Subject
  const {data:p}=await sb.from('pages').select('id,title,content,updated_at').eq('subject_id',id).order('updated_at',{ascending:false})
  const pgs=(p??[]) as unknown as Pg[]
  const cur=pgs.find(x=>x.id===sp.p)??pgs[0]
  return <div className="space-y-4">
    <div><Link href="/pessoal/materias" className="text-xs text-muted hover:text-text">← Matérias</Link><h1 className="text-2xl font-semibold tracking-tight">{subj.name}</h1><p className="text-sm text-muted">{KINDS[subj.kind]??subj.kind}{subj.description?` · ${subj.description}`:''}</p><div className="mt-2"><DeleteButton id={subj.id} label="matéria/curso (e suas páginas)" action={deleteSubject}/></div></div>
    <Erro msg={sp.erro}/>
    <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
      <aside className="space-y-3">
        <form action={createPage.bind(null,id)} className="flex gap-2"><input name="title" placeholder="Nova página" className={inp}/><button className="shrink-0 rounded-lg bg-accent px-3 text-sm font-semibold text-bg">+</button></form>
        <ul className="space-y-1">{pgs.map(x=><li key={x.id}><Link href={`?p=${x.id}`} className={`block truncate rounded-lg px-3 py-2 text-sm ${cur?.id===x.id?'bg-surface2 text-text':'text-muted hover:bg-surface2/60'}`}>{x.title}</Link></li>)}</ul>
        {cur&&<details className="text-xs text-muted"><summary className="cursor-pointer">Excluir esta página</summary><form action={deletePage.bind(null,cur.id,id)} className="mt-2"><button className="rounded-lg border border-red-500/40 px-3 py-1.5 text-red-300">Confirmar exclusão</button></form></details>}</aside>
      <div className="min-w-0">{cur?<Editor key={cur.id} id={cur.id} title={cur.title} html={cur.content}/>:<p className="rounded-xl border border-line bg-surface p-6 text-sm text-muted">Esta matéria ainda não tem páginas. Crie a primeira ao lado.</p>}</div></div></div>
}
