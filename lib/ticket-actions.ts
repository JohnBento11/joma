'use server'
import {revalidatePath} from 'next/cache'
import {createClient} from '@/lib/supabase/server'
import {similarTicket,type DuplicateCandidate} from '@/lib/ticket-duplicates'
import {SELECT} from '@/lib/tickets'
import {fail,clearErro} from '@/lib/flash'
const rv=()=>['/corp','/corp/chamados','/corp/prazos','/corp/tarefas','/corp/relatorios','/corp/gestao','/corp/inteligencia','/corp/auditoria'].forEach(p=>revalidatePath(p))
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
export async function submitTicket(fd:FormData):Promise<{ok:boolean;error?:string;duplicates?:{id:string;number:number;title:string}[]}>{
  const sb=await createClient();const {data:{user}}=await sb.auth.getUser()
  if(!user)return {ok:false,error:'Sessão expirada. Entre novamente.'}
  const {data:workspace,error:wsError}=await sb.rpc('my_workspace')
  if(wsError||!workspace)return {ok:false,error:'Não foi possível localizar o workspace.'}
  const ws=workspace as string
  const title=g(fd,'title');if(!title)return {ok:false,error:'Informe um título.'}
  // O UUID da tentativa é a própria chave primária: mesmo dois pedidos concorrentes
  // não conseguem inserir duas linhas com a mesma chave, sem precisar de migração.
  const id=g(fd,'attempt_id')
  if(!id||! /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))return {ok:false,error:'Tentativa inválida. Reabra o formulário.'}
  const prior=await sb.from('tickets').select('id').eq('id',id).eq('workspace_id',ws).eq('created_by',user.id).maybeSingle()
  if(prior.error)return {ok:false,error:'Não foi possível verificar a tentativa. Tente novamente.'}
  if(prior.data){rv();return {ok:true}}
  const draft={title,description:g(fd,'description'),requester_name:g(fd,'requester_name'),department:g(fd,'department')}
  if(fd.get('confirm_duplicate')!=='yes'){
    const recent=await sb.from('tickets').select('id,number,title,description,requester_name,department').eq('workspace_id',ws).not('status','in','(resolvido,cancelado)').gte('opened_at',new Date(Date.now()-60*60*1000).toISOString()).order('opened_at',{ascending:false}).limit(150)
    if(recent.error)return {ok:false,error:'Não foi possível verificar possíveis duplicatas. Tente novamente.'}
    const duplicates=(recent.data??[]).filter(row=>similarTicket(draft,row as DuplicateCandidate)).slice(0,3).map(({id,number,title})=>({id,number,title}))
    if(duplicates.length)return {ok:false,duplicates}
  }
  const {error}=await sb.from('tickets').insert({id,workspace_id:ws,created_by:user.id,...draft,equipment:g(fd,'equipment'),category:g(fd,'category'),assignee_id:g(fd,'assignee_id')??user.id,due_date:g(fd,'due_date'),scheduled_date:g(fd,'scheduled_date'),priority:g(fd,'priority')??'media',attention:g(fd,'attention'),impact:g(fd,'impact'),dependencies:g(fd,'dependencies'),next_action:g(fd,'next_action'),est_minutes:n(fd,'est_minutes')})
  if(error){
    if(error.code==='23505'){
      const retry=await sb.from('tickets').select('id').eq('id',id).eq('workspace_id',ws).eq('created_by',user.id).maybeSingle()
      if(retry.data){rv();return {ok:true}}
    }
    return {ok:false,error:error.message}
  }
  rv();return {ok:true}
}
export async function createTicket(fd:FormData){
  if(!fd.has('attempt_id'))fd.set('attempt_id',crypto.randomUUID())
  const result=await submitTicket(fd)
  if(!result.ok)return fail(result.error??'Possível chamado duplicado. Abra o formulário completo para confirmar.')
  return clearErro()
}
export async function getTicketDetails(id:string){
  const sb=await createClient();const {data:{user}}=await sb.auth.getUser()
  if(!user)return null
  const {data,error}=await sb.from('tickets').select(SELECT).eq('id',id).maybeSingle()
  if(error||!data)return null
  return data as unknown as import('@/lib/tickets').Ticket
}
export async function setTicketResolved(id:string,done:boolean){
  const {sb,ws}=await ctx()
  const {error}=await sb.from('tickets').update({status:done?'resolvido':'em_andamento',resolved_at:done?new Date().toISOString():null,updated_at:new Date().toISOString(),needs_review:false}).eq('workspace_id',ws).eq('id',id).in('status',done?['novo','pendente','em_andamento','aguardando_usuario','aguardando_terceiro']:['resolvido'])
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
  const {error}=await sb.from('tickets').update({...(fd.has('description')?{description:g(fd,'description')}:{ }),status:g(fd,'status')??'novo',priority:g(fd,'priority')??'media',due_date:g(fd,'due_date'),...(fd.has('scheduled_date')?{scheduled_date:g(fd,'scheduled_date')}:{ }),assignee_id:g(fd,'assignee_id'),next_action:g(fd,'next_action'),attention:g(fd,'attention'),spent_minutes:n(fd,'spent_minutes'),needs_review:false,updated_at:new Date().toISOString()}).eq('id',id)
  if(error)return fail(error.message)
  rv();return clearErro()
}
export async function addCheck(ticketId:string,fd:FormData){
  const {sb}=await ctx();const text=g(fd,'text');if(!text)return
  const {error}=await sb.from('ticket_checklist').insert({ticket_id:ticketId,text})
  if(error)return fail(error.message)
  await sb.from('tickets').update({updated_at:new Date().toISOString()}).eq('id',ticketId)
  rv();return clearErro()
}
export async function toggleCheck(id:string,done:boolean){
  const {sb}=await ctx();const {error,data}=await sb.from('ticket_checklist').update({done}).eq('id',id).select('ticket_id').single()
  if(error)return fail(error.message)
  if(data)await sb.from('tickets').update({updated_at:new Date().toISOString()}).eq('id',data.ticket_id)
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

// Ações rápidas da linha do tempo. Retornam resultado explícito para manter
// o painel aberto, evitar envio duplo e reanalisar a fila após persistência.
type ActivityResult={ok:boolean;error?:string}
async function activityContext(ticketId:string){
  const sb=await createClient()
  const {data:{user}}=await sb.auth.getUser()
  if(!user)return null
  const {data:ws,error}=await sb.rpc('my_workspace')
  if(error||!ws)return null
  const ticket=await sb.from('tickets').select('id,status,updated_at,next_action').eq('id',ticketId).eq('workspace_id',ws).maybeSingle()
  if(ticket.error||!ticket.data)return null
  return {sb,user,ws:ws as string,ticket:ticket.data}
}
export async function registerTicketUpdate(ticketId:string,attemptId:string,rawBody:string):Promise<ActivityResult>{
  if(typeof rawBody!=='string'||!rawBody.trim()||rawBody.trim().length>2000)return {ok:false,error:'Escreva uma atualização de até 2.000 caracteres.'}
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(attemptId))return {ok:false,error:'Identificador de tentativa inválido.'}
  const context=await activityContext(ticketId)
  if(!context)return {ok:false,error:'Chamado indisponível ou sessão expirada.'}
  const {sb,user,ws}=context
  const body=rawBody.trim()
  const lookup=()=>sb.from('ticket_comments').select('id,body').eq('id',attemptId).eq('ticket_id',ticketId).eq('user_id',user.id).maybeSingle()
  let existing=await lookup()
  if(existing.error)return {ok:false,error:'Não foi possível verificar o envio anterior.'}
  if(!existing.data){
    const {error}=await sb.from('ticket_comments').insert({id:attemptId,ticket_id:ticketId,user_id:user.id,body})
    if(error){
      if(error.code!=='23505')return {ok:false,error:'Não foi possível registrar a atualização.'}
      existing=await lookup()
      if(existing.error||!existing.data)return {ok:false,error:'Não foi possível confirmar a atualização.'}
    }
  }
  if(existing.data&&existing.data.body!==body)return {ok:false,error:'Esta tentativa já registrou outro conteúdo. Recarregue o chamado.'}
  // O comentário persistido é a fonte da análise, mesmo se o toque de
  // updated_at falhar. A tentativa é idempotente pela chave primária.
  await sb.from('tickets').update({updated_at:new Date().toISOString()}).eq('id',ticketId).eq('workspace_id',ws)
  rv()
  return {ok:true}
}
export async function saveTicketProgress(ticketId:string,expectedVersion:string,status:string,nextAction:string):Promise<ActivityResult>{
  if(!['novo','pendente','em_andamento','aguardando_usuario','aguardando_terceiro'].includes(status))return {ok:false,error:'Status de andamento inválido. Use Concluir ou Reabrir para encerramentos.'}
  if(typeof nextAction!=='string'||nextAction.trim().length>1000)return {ok:false,error:'A próxima ação pode ter até 1.000 caracteres.'}
  const context=await activityContext(ticketId)
  if(!context)return {ok:false,error:'Chamado indisponível ou sessão expirada.'}
  const {sb,ws,ticket}=context
  if(['resolvido','cancelado'].includes(ticket.status))return {ok:false,error:'O chamado está encerrado. Reabra antes de editar o andamento.'}
  const next=nextAction.trim()||null
  if(ticket.status===status&&ticket.next_action===next){rv();return {ok:true}}
  if(ticket.updated_at!==expectedVersion)return {ok:false,error:'O chamado foi atualizado por outra ação. Recarregue o histórico antes de salvar novamente.'}
  const {data,error}=await sb.from('tickets').update({status,next_action:next,updated_at:new Date().toISOString()}).eq('id',ticketId).eq('workspace_id',ws).eq('updated_at',expectedVersion).select('id').maybeSingle()
  if(error||!data)return {ok:false,error:'Não foi possível salvar. O chamado pode ter sido atualizado; recarregue e tente novamente.'}
  rv();return {ok:true}
}
