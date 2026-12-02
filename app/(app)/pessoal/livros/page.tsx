import {createClient} from '@/lib/supabase/server'
import Erro from '@/components/erro'
import {inp,F} from '@/components/ticket-card'
import {createBook,updateBook,deleteBook} from '@/lib/study-actions'
type B={id:string;title:string;author:string|null;total_pages:number|null;current_page:number;status:string;notes:string|null}
const ST:Record<string,string>={quero_ler:'Quero ler',lendo:'Lendo',lido:'Lido'}
export default async function Livros({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}){
  const sp=await searchParams;const sb=await createClient()
  const {data}=await sb.from('books').select('id,title,author,total_pages,current_page,status,notes').order('created_at',{ascending:false})
  const books=(data??[]) as unknown as B[]
  const order=['lendo','quero_ler','lido']
  return <div className="space-y-5"><h1 className="text-2xl font-semibold tracking-tight">Livros</h1><Erro msg={sp.erro}/>
    <form action={createBook} className="grid gap-3 rounded-xl border border-line bg-surface p-4 sm:grid-cols-2 xl:grid-cols-5">
      <div className="xl:col-span-2"><F l="Título *"><input name="title" required className={inp}/></F></div><F l="Autor"><input name="author" className={inp}/></F>
      <F l="Total de páginas"><input type="number" min="1" name="total_pages" className={inp}/></F>
      <F l="Situação"><select name="status" defaultValue="quero_ler" className={inp}>{Object.entries(ST).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>
      <button className="rounded-lg bg-accent py-2 text-sm font-semibold text-bg sm:col-span-2 xl:col-span-5">Adicionar livro</button></form>
    {books.length===0&&<p className="rounded-xl border border-line bg-surface p-6 text-sm text-muted">Nenhum livro cadastrado.</p>}
    {order.map(s=>{const list=books.filter(b=>b.status===s);return list.length?<section key={s}><h2 className="mb-2 text-sm font-semibold">{ST[s]} ({list.length})</h2>
      <div className="grid gap-3 xl:grid-cols-2 2xl:grid-cols-3">{list.map(b=>{const pct=b.total_pages?Math.min(100,Math.round(b.current_page/b.total_pages*100)):0
        return <details key={b.id} className="rounded-xl border border-line bg-surface"><summary className="cursor-pointer list-none p-4 [&::-webkit-details-marker]:hidden">
          <p className="font-medium">{b.title}</p><p className="text-xs text-muted">{b.author??'Autor não informado'}</p>
          {b.total_pages&&<div className="mt-3 flex items-center gap-3"><div className="h-2 flex-1 rounded bg-surface2"><div className="h-2 rounded bg-accent" style={{width:pct+'%'}}/></div><span className="text-xs text-muted">{b.current_page}/{b.total_pages} ({pct}%)</span></div>}</summary>
          <div className="space-y-3 border-t border-line p-4"><form action={updateBook.bind(null,b.id,b.total_pages)} className="grid gap-2">
            <F l="Situação"><select name="status" defaultValue={b.status} className={inp}>{Object.entries(ST).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>
            <F l="Página atual"><input type="number" min="0" name="current_page" defaultValue={b.current_page} className={inp}/></F>
            <F l="Anotações"><textarea name="notes" rows={2} defaultValue={b.notes??''} className={inp}/></F>
            <button className="rounded-lg bg-accent py-2 text-sm font-semibold text-bg">Salvar</button></form>
            <details className="text-xs text-muted"><summary className="cursor-pointer">Excluir livro</summary><form action={deleteBook.bind(null,b.id)} className="mt-2"><button className="rounded-lg border border-red-500/40 px-3 py-1.5 text-red-300">Confirmar exclusão</button></form></details></div></details>})}</div></section>:null})}</div>
}
