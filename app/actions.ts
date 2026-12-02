'use server'
import {revalidatePath} from 'next/cache'
import {createClient} from '@/lib/supabase/server'
import {fail,clearErro} from '@/lib/flash'
export async function addTask(env:string,fd:FormData){
  const p='/'+env
  const sb=await createClient();const {data:{user}}=await sb.auth.getUser()
  if(!user)return fail('Sessão expirada. Entre de novo.',p)
  const title=String(fd.get('title')||'').trim();if(!title)return
  const due=String(fd.get('due')||'')||null
  let workspace_id:string|null=null
  if(env==='corp'){
    const {data,error}=await sb.rpc('my_workspace')
    if(error)return fail('Erro ao localizar o workspace: '+error.message,p)
    if(!data)return fail('Usuário sem workspace corporativo.',p)
    workspace_id=data as string
  }
  const {error}=await sb.from('tasks').insert({scope:env,owner_id:user.id,workspace_id,title,due_date:due})
  if(error)return fail(error.message,p)
  revalidatePath(p);return clearErro(p)
}
export async function toggleTask(env:string,id:string,done:boolean){
  const p='/'+env;const sb=await createClient()
  const {error}=await sb.from('tasks').update({status:done?'concluida':'aberta',done_at:done?new Date().toISOString():null}).eq('id',id)
  if(error)return fail(error.message,p)
  revalidatePath(p);return clearErro(p)
}
