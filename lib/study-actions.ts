'use server'
import {revalidatePath} from 'next/cache'
import {redirect} from 'next/navigation'
import {createClient} from '@/lib/supabase/server'
import {fail,clearErro} from '@/lib/flash'
import {COLORS,type Edit,type Note} from '@/lib/study-types'
type R={ok:boolean;error?:string}
const rv=()=>revalidatePath('/pessoal','layout')
const g=(fd:FormData,k:string)=>{const v=String(fd.get(k)??'').trim();return v||null}
const num=(fd:FormData,k:string)=>{const v=Number(fd.get(k));return Number.isFinite(v)&&v>=0&&String(fd.get(k)??'')!==''?Math.floor(v):null}
const clean=(h:string)=>h.replace(/<\s*(script|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,'').replace(/<\s*\/?\s*(script|iframe|object|embed)[^>]*>/gi,'').replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,'').replace(/javascript:/gi,'')
async function me(){const sb=await createClient();const {data:{user}}=await sb.auth.getUser();return {sb,user}}
const NEED='Sessão expirada. Entre de novo.'

export async function createSubject(fd:FormData){
  const P='/pessoal/materias';const {sb,user}=await me();if(!user)return fail(NEED,P)
  const name=g(fd,'name');if(!name)return
  const {error}=await sb.from('subjects').insert({owner_id:user.id,name,kind:g(fd,'kind')??'materia',parent_id:g(fd,'parent_id'),description:g(fd,'description')})
  if(error)return fail(error.message,P)
  rv();return clearErro(P)
}
export async function deleteSubject(id:string){
  const P='/pessoal/materias';const {sb}=await me();const {error}=await sb.from('subjects').delete().eq('id',id)
  if(error)return fail(error.message,P);rv();return clearErro(P)
}
export async function createPage(subjectId:string,fd:FormData){
  const P='/pessoal/materias/'+subjectId;const {sb,user}=await me();if(!user)return fail(NEED,P)
  const {data,error}=await sb.from('pages').insert({owner_id:user.id,subject_id:subjectId,title:g(fd,'title')??'Sem título'}).select('id').single()
  if(error||!data)return fail(error?.message??'Falha ao criar a página.',P)
  rv();redirect(`${P}?p=${(data as {id:string}).id}`)
}
export async function deletePage(id:string,subjectId:string){
  const P='/pessoal/materias/'+subjectId;const {sb}=await me()
  const {error}=await sb.from('pages').delete().eq('id',id)
  if(error)return fail(error.message,P)
  rv();redirect(P)
}
export async function savePage(id:string,title:string,content:string):Promise<R>{
  if(content.length>800000)return {ok:false,error:'Página grande demais.'}
  const {sb}=await me()
  const {error}=await sb.from('pages').update({title:title.trim()||'Sem título',content:clean(content),updated_at:new Date().toISOString()}).eq('id',id)
  return error?{ok:false,error:error.message}:{ok:true}
}
export async function createBook(fd:FormData){
  const P='/pessoal/livros';const {sb,user}=await me();if(!user)return fail(NEED,P)
  const title=g(fd,'title');if(!title)return
  const {error}=await sb.from('books').insert({owner_id:user.id,title,author:g(fd,'author'),total_pages:num(fd,'total_pages'),status:g(fd,'status')??'quero_ler'})
  if(error)return fail(error.message,P)
  rv();return clearErro(P)
}
export async function updateBook(id:string,total:number|null,fd:FormData){
  const P='/pessoal/livros';const {sb}=await me()
  const status=g(fd,'status')??'quero_ler';let cur=num(fd,'current_page')??0
  if(status==='lido'&&total)cur=total
  const today=new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'})
  const patch:Record<string,unknown>={status,current_page:cur,notes:g(fd,'notes')}
  if(status==='lendo')patch.started_at=today
  patch.finished_at=status==='lido'?today:null
  const {error}=await sb.from('books').update(patch).eq('id',id)
  if(error)return fail(error.message,P)
  rv();return clearErro(P)
}
export async function deleteBook(id:string){
  const P='/pessoal/livros';const {sb}=await me();const {error}=await sb.from('books').delete().eq('id',id)
  if(error)return fail(error.message,P)
  rv();return clearErro(P)
}
export async function createNote(pos:{x:number;y:number}):Promise<R&{note?:Note}>{
  const {sb,user}=await me();if(!user)return {ok:false,error:NEED}
  const {data,error}=await sb.from('notes').insert({owner_id:user.id,x:Math.round(pos.x),y:Math.round(pos.y)}).select('id,body,color,pinned,tags,subject_id,x,y,w,h').single()
  if(error||!data)return {ok:false,error:error?.message??'Falha ao criar.'}
  return {ok:true,note:data as unknown as Note}
}
export async function updateNote(id:string,p:Edit):Promise<R>{
  const {sb}=await me();const patch:Record<string,unknown>={updated_at:new Date().toISOString()}
  if(p.body!==undefined)patch.body=p.body.slice(0,5000)
  if(p.color!==undefined&&p.color in COLORS)patch.color=p.color
  if(p.pinned!==undefined)patch.pinned=p.pinned
  if(p.tags!==undefined)patch.tags=p.tags.slice(0,10).map(t=>t.slice(0,30))
  if(p.subject_id!==undefined)patch.subject_id=p.subject_id||null
  const {error}=await sb.from('notes').update(patch).eq('id',id)
  return error?{ok:false,error:error.message}:{ok:true}
}
export async function moveNote(id:string,x:number,y:number,w:number,h:number):Promise<R>{
  const {sb}=await me()
  const {error}=await sb.from('notes').update({x:Math.max(0,Math.round(x)),y:Math.max(0,Math.round(y)),w:Math.max(160,Math.round(w)),h:Math.max(120,Math.round(h))}).eq('id',id)
  return error?{ok:false,error:error.message}:{ok:true}
}
export async function deleteNote(id:string):Promise<R>{
  const {sb}=await me();const {error}=await sb.from('notes').delete().eq('id',id)
  return error?{ok:false,error:error.message}:{ok:true}
}
export async function noteToTask(id:string):Promise<R>{
  const {sb,user}=await me();if(!user)return {ok:false,error:NEED}
  const {data,error}=await sb.from('notes').select('body').eq('id',id).single()
  if(error||!data)return {ok:false,error:error?.message??'Nota não encontrada.'}
  const title=((data as {body:string}).body.split('\n')[0]||'').trim().slice(0,120)
  if(!title)return {ok:false,error:'Escreva algo no post-it antes.'}
  const r=await sb.from('tasks').insert({scope:'pessoal',owner_id:user.id,title})
  if(r.error)return {ok:false,error:r.error.message}
  rv();return {ok:true}
}
