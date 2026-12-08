'use server'
import {revalidatePath} from 'next/cache'
import {createClient} from '@/lib/supabase/server'
import {fail,clearErro} from '@/lib/flash'
const rv=()=>['/corp','/corp/chamados','/corp/prazos','/corp/tarefas','/corp/relatorios'].forEach(p=>revalidatePath(p))
const g=(fd:FormData,k:string)=>{const v=String(fd.get(k)??'').trim();return v||null}
const n=(fd:FormData,k:string)=>{const v=Number(fd.get(k));return Number.isFinite(v)&&v>0?v:null}
async function ctx(){
  const sb=await createClient();const {data:{user}}=await sb.auth.getUser()
  if(!user)return fail('Sessão expirada. Entre de novo.')
  const {data,error}=await sb.rpc('my_workspace')
  if(error)return fail('Erro ao localizar o workspace: '+error.message)
  if(!data)return fail('Usuário sem workspace corporativo.')
  return {sb,user,ws:data as string}
}
export async function createTicket(fd:FormData){
  const {sb,user,ws}=await ctx();const title=g(fd,'title');if(!title)return
  const {error}=await sb.from('tickets').insert({workspace_id:ws,created_by:user.id,title,description:g(fd,'description'),requester_name:g(fd,'requester_name'),department:g(fd,'department'),equipment:g(fd,'equipment'),category:g(fd,'category'),assignee_id:g(fd,'assignee_id')??user.id,due_date:g(fd,'due_date'),scheduled_date:g(fd,'scheduled_date'),priority:g(fd,'priority')??'media',attention:g(fd,'attention'),impact:g(fd,'impact'),dependencies:g(fd,'dependencies'),next_action:g(fd,'next_action'),est_minutes:n(fd,'est_minutes')})
  if(error)return fail(error.message)
  rv();return clearErro()
}
export async function deleteTicket(id:string){
  const {sb}=await ctx()
  const {error}=await sb.from('tickets').delete().eq('id',id)
  if(error)return fail(error.message,'/corp/chamados')
  rv();return clearErro('/corp/chamados')
}
export async function updateTicket(id:string,fd:FormData){
  const {sb}=await ctx()
  const {error}=await sb.from('tickets').update({status:g(fd,'status')??'novo',priority:g(fd,'priority')??'media',due_date:g(fd,'due_date'),...(fd.has('scheduled_date')?{scheduled_date:g(fd,'scheduled_date')}:{ }),assignee_id:g(fd,'assignee_id'),next_action:g(fd,'next_action'),attention:g(fd,'attention'),spent_minutes:n(fd,'spent_minutes'),needs_review:false,updated_at:new Date().toISOString()}).eq('id',id)
  if(error)return fail(error.message)
  rv();return clearErro()
}
export async function addCheck(ticketId:string,fd:FormData){
  const {sb}=await ctx();const text=g(fd,'text');if(!text)return
  const {error}=await sb.from('ticket_checklist').insert({ticket_id:ticketId,text})
  if(error)return fail(error.message)
  rv();return clearErro()
}
export async function toggleCheck(id:string,done:boolean){
  const {sb}=await ctx();const {error}=await sb.from('ticket_checklist').update({done}).eq('id',id)
  if(error)return fail(error.message)
  rv();return clearErro()
}
export async function addCorpTask(fd:FormData){
  const {sb,user,ws}=await ctx();const title=g(fd,'title');if(!title)return
  const {error}=await sb.from('tasks').insert({scope:'corp',owner_id:user.id,workspace_id:ws,title,due_date:g(fd,'due_date'),priority:g(fd,'priority')??'media',ticket_id:g(fd,'ticket_id'),assignee_id:g(fd,'assignee_id')??user.id})
  if(error)return fail(error.message,'/corp/tarefas')
  rv();return clearErro('/corp/tarefas')
}
export async function deleteCorpTask(id:string){
  const {sb}=await ctx()
  const {error}=await sb.from('tasks').delete().eq('id',id).eq('scope','corp')
  if(error)return fail(error.message,'/corp/tarefas')
  rv();return clearErro('/corp/tarefas')
}
export async function toggleCorpTask(id:string,done:boolean){
  const {sb}=await ctx();const {error}=await sb.from('tasks').update({status:done?'concluida':'aberta',done_at:done?new Date().toISOString():null}).eq('id',id)
  if(error)return fail(error.message,'/corp/tarefas')
  rv();return clearErro('/corp/tarefas')
}
export async function addComment(ticketId:string,fd:FormData){
  const {sb,user}=await ctx();const body=g(fd,'body');if(!body)return
  const {error}=await sb.from('ticket_comments').insert({ticket_id:ticketId,user_id:user.id,body:body.slice(0,2000)})
  if(error)return fail(error.message)
  await sb.from('tickets').update({updated_at:new Date().toISOString()}).eq('id',ticketId)
  rv();return clearErro()
}
