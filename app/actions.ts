'use server'
import {revalidatePath} from 'next/cache'
import {createClient} from '@/lib/supabase/server'
export async function addTask(env:string,fd:FormData){
  const sb=await createClient();const {data:{user}}=await sb.auth.getUser();if(!user)return
  const title=String(fd.get('title')||'').trim();if(!title)return
  const due=String(fd.get('due')||'')||null
  let workspace_id=null
  if(env==='corp'){const {data}=await sb.from('workspace_members').select('workspace_id').eq('user_id',user.id).limit(1).single();workspace_id=data?.workspace_id??null}
  await sb.from('tasks').insert({scope:env,owner_id:user.id,workspace_id,title,due_date:due})
  revalidatePath('/'+env)
}
export async function toggleTask(env:string,id:string,done:boolean){
  const sb=await createClient()
  await sb.from('tasks').update({status:done?'concluida':'aberta',done_at:done?new Date().toISOString():null}).eq('id',id)
  revalidatePath('/'+env)
}
