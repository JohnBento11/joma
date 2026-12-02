'use server'
import {revalidatePath} from 'next/cache'
import {createClient} from '@/lib/supabase/server'
import type {Hit} from '@/lib/palette-types'
type R={ok:boolean;error?:string}
const NEED='Sessão expirada. Entre de novo.'
async function me(){const sb=await createClient();const {data:{user}}=await sb.auth.getUser();return {sb,user}}
const rows=(d:unknown)=>(d??[]) as Record<string,string>[]
export async function searchAll(env:string,q:string):Promise<Hit[]>{
  const s=q.replace(/[%_\\,()]/g,' ').trim().slice(0,60);if(s.length<2)return []
  const {sb,user}=await me();if(!user)return []
  const like=`%${s}%`
  if(env==='corp'){
    const [t,k]=await Promise.all([sb.from('tickets').select('number,title,status').ilike('title',like).limit(6),sb.from('tasks').select('title').eq('scope','corp').ilike('title',like).limit(5)])
    return [...rows(t.data).map(x=>({label:`#${x.number} ${x.title}`,sub:'Chamado',href:`/corp/chamados?status=todos&q=${x.number}`})),...rows(k.data).map(x=>({label:x.title,sub:'Tarefa',href:'/corp/tarefas'}))]
  }
  const [p,m,n,b,g]=await Promise.all([sb.from('pages').select('id,title,subject_id').ilike('title',like).limit(5),sb.from('subjects').select('id,name').ilike('name',like).limit(4),sb.from('notes').select('body').ilike('body',like).limit(4),sb.from('books').select('title').ilike('title',like).limit(4),sb.from('goals').select('name').ilike('name',like).limit(4)])
  return [...rows(p.data).map(x=>({label:x.title,sub:'Página',href:`/pessoal/materias/${x.subject_id}?p=${x.id}`})),...rows(m.data).map(x=>({label:x.name,sub:'Matéria',href:`/pessoal/materias/${x.id}`})),
    ...rows(n.data).map(x=>({label:x.body.split('\n')[0].slice(0,60),sub:'Post-it',href:'/pessoal/post-its'})),...rows(b.data).map(x=>({label:x.title,sub:'Livro',href:'/pessoal/livros'})),...rows(g.data).map(x=>({label:x.name,sub:'Meta',href:'/pessoal/metas'}))]
}
async function corpWs(sb:Awaited<ReturnType<typeof createClient>>){const {data,error}=await sb.rpc('my_workspace');return error||!data?null:data as string}
export async function quickTicket(title:string):Promise<R>{
  const {sb,user}=await me();if(!user)return {ok:false,error:NEED};const t=title.trim().slice(0,200);if(!t)return {ok:false,error:'Digite um título.'}
  const ws=await corpWs(sb);if(!ws)return {ok:false,error:'Usuário sem workspace corporativo.'}
  const {error}=await sb.from('tickets').insert({workspace_id:ws,created_by:user.id,title:t,assignee_id:user.id})
  if(error)return {ok:false,error:error.message};revalidatePath('/corp','layout');return {ok:true}
}
export async function quickTask(env:string,title:string):Promise<R>{
  const {sb,user}=await me();if(!user)return {ok:false,error:NEED};const t=title.trim().slice(0,200);if(!t)return {ok:false,error:'Digite um título.'}
  const scope=env==='corp'?'corp':'pessoal';const ws=scope==='corp'?await corpWs(sb):null
  if(scope==='corp'&&!ws)return {ok:false,error:'Usuário sem workspace corporativo.'}
  const {error}=await sb.from('tasks').insert({scope,owner_id:user.id,workspace_id:ws,title:t,assignee_id:scope==='corp'?user.id:null})
  if(error)return {ok:false,error:error.message};revalidatePath('/'+scope,'layout');return {ok:true}
}
export async function quickNote(body:string):Promise<R>{
  const {sb,user}=await me();if(!user)return {ok:false,error:NEED}
  const {error}=await sb.from('notes').insert({owner_id:user.id,body:body.trim().slice(0,5000)})
  if(error)return {ok:false,error:error.message};revalidatePath('/pessoal','layout');return {ok:true}
}
