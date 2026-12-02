'use server'
import {revalidatePath} from 'next/cache'
import {createClient} from '@/lib/supabase/server'
const rv=()=>['/corp','/corp/chamados','/corp/prazos','/corp/tarefas','/corp/relatorios'].forEach(p=>revalidatePath(p))
const g=(fd:FormData,k:string)=>{const v=String(fd.get(k)??'').trim();return v||null}
const n=(fd:FormData,k:string)=>{const v=Number(fd.get(k));return Number.isFinite(v)&&v>0?v:null}
const ck=(e:{message:string}|null)=>{if(e)throw new Error(e.message)}
async function ctx(){
  const sb=await createClient();const {data:{user}}=await sb.auth.getUser()
  if(!user)throw new Error('Sessão expirada. Entre de novo.')
  const {data}=await sb.from('workspace_members').select('workspace_id').eq('user_id',user.id).limit(1).single()
  return {sb,user,ws:(data?.workspace_id??null) as string|null}
}
export async function createTicket(fd:FormData){
  const {sb,user,ws}=await ctx();if(!ws)throw new Error('Usuário sem workspace corporativo.')
  const title=g(fd,'title');if(!title)return
  ck((await sb.from('tickets').insert({workspace_id:ws,created_by:user.id,title,description:g(fd,'description'),requester_name:g(fd,'requester_name'),department:g(fd,'department'),equipment:g(fd,'equipment'),category:g(fd,'category'),assignee_id:g(fd,'assignee_id')??user.id,due_date:g(fd,'due_date'),priority:g(fd,'priority')??'media',attention:g(fd,'attention'),impact:g(fd,'impact'),dependencies:g(fd,'dependencies'),next_action:g(fd,'next_action'),est_minutes:n(fd,'est_minutes')})).error)
  rv()
}
export async function updateTicket(id:string,fd:FormData){
  const {sb}=await ctx()
  ck((await sb.from('tickets').update({status:g(fd,'status')??'novo',priority:g(fd,'priority')??'media',due_date:g(fd,'due_date'),assignee_id:g(fd,'assignee_id'),next_action:g(fd,'next_action'),attention:g(fd,'attention'),spent_minutes:n(fd,'spent_minutes')}).eq('id',id)).error)
  rv()
}
export async function addCheck(ticketId:string,fd:FormData){
  const {sb}=await ctx();const text=g(fd,'text');if(!text)return
  ck((await sb.from('ticket_checklist').insert({ticket_id:ticketId,text})).error);rv()
}
export async function toggleCheck(id:string,done:boolean){
  const {sb}=await ctx();ck((await sb.from('ticket_checklist').update({done}).eq('id',id)).error);rv()
}
export async function addCorpTask(fd:FormData){
  const {sb,user,ws}=await ctx();if(!ws)throw new Error('Usuário sem workspace corporativo.')
  const title=g(fd,'title');if(!title)return
  ck((await sb.from('tasks').insert({scope:'corp',owner_id:user.id,workspace_id:ws,title,due_date:g(fd,'due_date'),priority:g(fd,'priority')??'media',ticket_id:g(fd,'ticket_id'),assignee_id:g(fd,'assignee_id')??user.id})).error);rv()
}
export async function toggleCorpTask(id:string,done:boolean){
  const {sb}=await ctx();ck((await sb.from('tasks').update({status:done?'concluida':'aberta',done_at:done?new Date().toISOString():null}).eq('id',id)).error);rv()
}
