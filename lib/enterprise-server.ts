import {createClient} from './supabase/server'
import {redirect} from 'next/navigation'
import {type Ticket} from './tickets'
import {ANALYSIS_SELECT} from './intelligence'
export async function enterpriseContext(manager=false){
 const sb=await createClient()
 const {data:{user}}=await sb.auth.getUser()
 if(!user)redirect('/login')
 const {data:membership,error}=await sb.from('workspace_members').select('workspace_id,role').eq('user_id',user.id).order('workspace_id').limit(1).maybeSingle()
 if(error||!membership) return null
 if(manager&&!['admin','manager'].includes(membership.role))return null
 return {sb,user,workspace:membership.workspace_id as string,role:membership.role as string}
}
export async function enterpriseTickets(ctx:NonNullable<Awaited<ReturnType<typeof enterpriseContext>>>,activeOnly=false){
 // Explicit tenant scope in addition to RLS; stable pagination.
 const rows:Ticket[]=[]
 for(let offset=0;;offset+=250){
  let q=ctx.sb.from('tickets').select(ANALYSIS_SELECT+',resolved_at').eq('workspace_id',ctx.workspace)
  if(activeOnly)q=q.not('status','in','(resolvido,cancelado)')
  const {data,error}=await q.order('id').range(offset,offset+249).order('created_at',{referencedTable:'events',ascending:false}).limit(8,{referencedTable:'events'})
  if(error)return {rows:[],error:true}
  rows.push(...(data??[]) as unknown as Ticket[])
  if(!data||data.length<250)return {rows,error:false}
 }
}
