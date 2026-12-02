'use server'
import {revalidatePath} from 'next/cache'
import {redirect} from 'next/navigation'
import {createClient} from '@/lib/supabase/server'
import {fail,clearErro} from '@/lib/flash'
import {TRIG,ACT,sentence} from '@/lib/automation-types'
import {PRIO} from '@/lib/tickets'
const P='/corp/automacoes'
const g=(fd:FormData,k:string)=>{const v=String(fd.get(k)??'').trim();return v||null}
const done=async()=>{revalidatePath('/corp','layout');return clearErro(P)}
async function ctx(){
  const sb=await createClient();const {data:{user}}=await sb.auth.getUser()
  if(!user)return fail('Sessão expirada. Entre de novo.',P)
  const {data,error}=await sb.rpc('my_workspace')
  if(error||!data)return fail(error?.message??'Usuário sem workspace corporativo.',P)
  return {sb,user,ws:data as string}
}
function parse(fd:FormData){
  const trig=g(fd,'trigger_kind')??'',act=g(fd,'action_kind')??''
  if(!(trig in TRIG)||!(act in ACT))return null
  const raw=Number(fd.get('trigger_value')),val=TRIG[trig].unit?(Number.isFinite(raw)&&raw>0?Math.min(Math.round(raw),9999):TRIG[trig].def):null
  const av=act==='set_priority'?(g(fd,'action_value')&&(g(fd,'action_value') as string) in PRIO?g(fd,'action_value'):'alta'):null
  return {trigger_kind:trig,trigger_value:val,action_kind:act,action_value:av}
}
export async function createRule(fd:FormData){
  const {sb,user,ws}=await ctx();const p=parse(fd);if(!p)return fail('Regra inválida.',P)
  const {error}=await sb.from('automation_rules').insert({...p,workspace_id:ws,created_by:user.id,name:g(fd,'name')??sentence(p)})
  if(error)return fail(error.message,P);return done()
}
export async function updateRule(id:string,fd:FormData){
  const {sb}=await ctx();const p=parse(fd);if(!p)return fail('Regra inválida.',P)
  const {error}=await sb.from('automation_rules').update({...p,name:g(fd,'name')??sentence(p)}).eq('id',id)
  if(error)return fail(error.message,P);return done()
}
export async function toggleRule(id:string,active:boolean){
  const {sb}=await ctx();const {error}=await sb.from('automation_rules').update({active}).eq('id',id)
  if(error)return fail(error.message,P);return done()
}
export async function deleteRule(id:string){
  const {sb}=await ctx();const {error}=await sb.from('automation_rules').delete().eq('id',id)
  if(error)return fail(error.message,P);return done()
}
export async function seedRules(){
  const {sb,user,ws}=await ctx()
  const rows=[{trigger_kind:'ticket_due_within',trigger_value:24,action_kind:'mark_urgent',action_value:null},{trigger_kind:'ticket_stale',trigger_value:3,action_kind:'mark_review',action_value:null}]
  const {error}=await sb.from('automation_rules').insert(rows.map(r=>({...r,workspace_id:ws,created_by:user.id,name:sentence(r)})))
  if(error)return fail(error.message,P);return done()
}
export async function runNow(){
  const {sb}=await ctx();const {data,error}=await sb.rpc('run_automations')
  if(error)return fail(error.message,P)
  revalidatePath('/corp','layout');redirect(`${P}?ok=${Number(data)||0}`)
}
