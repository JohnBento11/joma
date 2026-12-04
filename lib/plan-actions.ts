'use server'
import {revalidatePath} from 'next/cache'
import {createClient} from '@/lib/supabase/server'
import {fail,clearErro} from '@/lib/flash'
import {toIso} from '@/lib/dates'
type R={ok:boolean;error?:string}
const rv=()=>revalidatePath('/pessoal','layout')
const g=(fd:FormData,k:string)=>{const v=String(fd.get(k)??'').trim();return v||null}
const NEED='Sessão expirada. Entre de novo.'
async function me(){const sb=await createClient();const {data:{user}}=await sb.auth.getUser();return {sb,user}}
const done=async(P:string)=>{rv();return clearErro(P)}

export async function deletePersonalTask(id:string){
  const P='/pessoal/calendario';const {sb,user}=await me();if(!user)return fail(NEED,P)
  const {error}=await sb.from('tasks').delete().eq('id',id).eq('scope','pessoal').eq('owner_id',user.id)
  if(error)return fail(error.message,P);return done(P)
}
export async function createGoal(fd:FormData){
  const P='/pessoal/metas';const {sb,user}=await me();if(!user)return fail(NEED,P)
  const name=g(fd,'name');if(!name)return
  const {data,error}=await sb.from('goals').insert({owner_id:user.id,name,description:g(fd,'description'),category:g(fd,'category')??'pessoal',due_date:g(fd,'due_date')}).select('id').single()
  if(error||!data)return fail(error?.message??'Falha ao criar a meta.',P)
  const id=(data as {id:string}).id
  const steps=(g(fd,'steps')??'').split('\n').map(s=>s.trim()).filter(Boolean).slice(0,30)
  if(steps.length){const r=await sb.from('goal_steps').insert(steps.map((text,i)=>({owner_id:user.id,goal_id:id,text,position:i})));if(r.error)return fail(r.error.message,P)}
  return done(P)
}
export async function addStep(goalId:string,fd:FormData){
  const P='/pessoal/metas';const {sb,user}=await me();if(!user)return fail(NEED,P)
  const text=g(fd,'text');if(!text)return
  const {error}=await sb.from('goal_steps').insert({owner_id:user.id,goal_id:goalId,text,position:99})
  if(error)return fail(error.message,P);return done(P)
}
export async function toggleStep(id:string,value:boolean){
  const P='/pessoal/metas';const {sb}=await me();const {error}=await sb.from('goal_steps').update({done:value}).eq('id',id)
  if(error)return fail(error.message,P);return done(P)
}
export async function setGoalStatus(id:string,status:string){
  const P='/pessoal/metas';const {sb}=await me()
  const {error}=await sb.from('goals').update({status,completed_at:status==='concluida'?new Date().toISOString():null}).eq('id',id)
  if(error)return fail(error.message,P);return done(P)
}
export async function deleteGoal(id:string){
  const P='/pessoal/metas';const {sb}=await me();const {error}=await sb.from('goals').delete().eq('id',id)
  if(error)return fail(error.message,P);return done(P)
}
export async function createHabit(fd:FormData){
  const P='/pessoal/habitos';const {sb,user}=await me();if(!user)return fail(NEED,P)
  const name=g(fd,'name');if(!name)return
  const t=Math.min(7,Math.max(1,Number(fd.get('target'))||7))
  const {error}=await sb.from('habits').insert({owner_id:user.id,name,target_per_week:t})
  if(error)return fail(error.message,P);return done(P)
}
export async function toggleHabit(habitId:string,day:string,isDone:boolean){
  const P='/pessoal/habitos';const {sb,user}=await me();if(!user)return fail(NEED,P)
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return fail('Data inválida.',P)
  const r=isDone?await sb.from('habit_logs').delete().eq('habit_id',habitId).eq('day',day):await sb.from('habit_logs').insert({owner_id:user.id,habit_id:habitId,day})
  if(r.error)return fail(r.error.message,P);return done(P)
}
export async function deleteHabit(id:string){
  const P='/pessoal/habitos';const {sb}=await me();const {error}=await sb.from('habits').delete().eq('id',id)
  if(error)return fail(error.message,P);return done(P)
}
export async function archiveHabit(id:string){
  const P='/pessoal/habitos';const {sb}=await me();const {error}=await sb.from('habits').update({archived:true}).eq('id',id)
  if(error)return fail(error.message,P);return done(P)
}
export async function createEvent(fd:FormData){
  const P='/pessoal/calendario';const {sb,user}=await me();if(!user)return fail(NEED,P)
  const title=g(fd,'title'),s=g(fd,'starts'),e=g(fd,'ends');if(!title||!s||!e)return
  const iso=(x:string)=>{try{return toIso(x)}catch{return null}}
  const a=iso(s),b=iso(e);if(!a||!b)return fail('Data inválida.',P)
  if(Date.parse(b)<=Date.parse(a))return fail('O fim precisa ser depois do início.',P)
  const {error}=await sb.from('events').insert({owner_id:user.id,title,kind:g(fd,'kind')??'compromisso',starts_at:a,ends_at:b,notes:g(fd,'notes')})
  if(error)return fail(error.message,P);return done(P)
}
export async function deleteEvent(id:string){
  const P='/pessoal/calendario';const {sb}=await me();const {error}=await sb.from('events').delete().eq('id',id)
  if(error)return fail(error.message,P);return done(P)
}
export type FocusCfg={kind:string;activity:string;goal:string;mode:string;focus:number;goalId:string;subjectId:string}
export async function startFocus(c:FocusCfg):Promise<R&{id?:string}>{
  const {sb,user}=await me();if(!user)return {ok:false,error:NEED}
  const kind=['estudo','trabalho','pessoal'].includes(c.kind)?c.kind:'estudo'
  const mode=['pomodoro','continuo','custom'].includes(c.mode)?c.mode:'pomodoro'
  const {data,error}=await sb.from('focus_sessions').insert({owner_id:user.id,kind,activity:c.activity.slice(0,200)||null,goal_text:c.goal.slice(0,300)||null,mode,planned_min:mode==='continuo'?null:Math.max(1,Math.min(600,Math.round(c.focus))),goal_id:c.goalId||null,subject_id:c.subjectId||null}).select('id').single()
  if(error||!data)return {ok:false,error:error?.message??'Falha ao iniciar.'}
  return {ok:true,id:(data as {id:string}).id}
}
export async function saveFocus(id:string,seconds:number,ended:boolean,completed:boolean):Promise<R>{
  const {sb}=await me()
  const patch:Record<string,unknown>={seconds:Math.max(0,Math.min(86400,Math.round(seconds)))}
  if(ended){patch.ended_at=new Date().toISOString();patch.completed=completed}
  const {error}=await sb.from('focus_sessions').update(patch).eq('id',id)
  if(!error&&ended)rv()
  return error?{ok:false,error:error.message}:{ok:true}
}
