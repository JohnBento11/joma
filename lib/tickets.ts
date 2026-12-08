export const STATUS:Record<string,string>={novo:'Novo',pendente:'Pendente',em_andamento:'Em andamento',aguardando_usuario:'Aguardando usuário',aguardando_terceiro:'Aguardando terceiro',resolvido:'Resolvido',cancelado:'Cancelado'}
export const PRIO:Record<string,string>={critica:'Crítica',alta:'Alta',media:'Média',baixa:'Baixa'}
export const PRIO_RANK:Record<string,number>={critica:0,alta:1,media:2,baixa:3}
export const PRIO_COLOR:Record<string,string>={critica:'bg-red-500/15 text-red-800',alta:'bg-amber-500/15 text-amber-800',media:'bg-sky-500/15 text-sky-800',baixa:'bg-zinc-500/20 text-zinc-700'}
export const CLOSED=['resolvido','cancelado']
export type Check={id:string;text:string;done:boolean}
export type Ev={id:string;kind:string;detail:string|null;created_at:string;user_id:string|null}
export type Person={id:string;name:string}
export type Cm={id:string;body:string;created_at:string;user_id:string|null}
export type Ticket={id:string;workspace_id:string;number:number;title:string;description:string|null;requester_name:string|null;department:string|null;equipment:string|null;category:string|null;assignee_id:string|null;opened_at:string;due_date:string|null;scheduled_date:string|null;priority:string;status:string;notes:string|null;attention:string|null;impact:string|null;dependencies:string|null;next_action:string|null;est_minutes:number|null;spent_minutes:number|null;resolved_at:string|null;updated_at:string;checklist:Check[];events:Ev[];comments:Cm[];urgent:boolean;needs_review:boolean}
export const tz='America/Sao_Paulo'
export const todayStr=()=>new Date().toLocaleDateString('en-CA',{timeZone:tz})
export function addDays(d:string,n:number){const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)}
export const daysTo=(d:string,today:string)=>Math.round((Date.parse(d)-Date.parse(today))/864e5)
export const fmt=(d:string|null)=>d?d.split('-').reverse().slice(0,2).join('/'):'—'
export function ago(iso:string){const m=Math.max(0,Math.floor((Date.now()-new Date(iso).getTime())/60000));if(m<60)return m+' min';const h=Math.floor(m/60);return h<24?h+' h':Math.floor(h/24)+' d'}
export async function loadTeam(sb:{from:(t:string)=>any}){ // eslint-disable-line
  const {data:mem}=await sb.from('workspace_members').select('user_id')
  const ids=((mem??[]) as {user_id:string}[]).map(m=>m.user_id)
  const {data:pr}=await sb.from('profiles').select('id,display_name').in('id',ids)
  const people:Person[]=((pr??[]) as {id:string;display_name:string|null}[]).map(p=>({id:p.id,name:p.display_name||'—'}))
  const names:Record<string,string>=Object.fromEntries(people.map(p=>[p.id,p.name]))
  return {people,names}
}
export const SELECT='*, checklist:ticket_checklist(id,text,done), events:ticket_events(id,kind,detail,created_at,user_id), comments:ticket_comments(id,body,created_at,user_id)'

/** Paginação estável para não esconder chamados mais antigos atrás de um limite de 500. */
export async function loadTicketRows(sb:import('@supabase/supabase-js').SupabaseClient,select:string,activeOnly=false){
  const data:unknown[]=[]
  const size=250
  for(let offset=0;;offset+=size){
    let query=sb.from('tickets').select(select)
    if(select.includes('events:ticket_events'))query=query.order('created_at',{referencedTable:'events',ascending:false}).limit(8,{referencedTable:'events'})
    if(activeOnly)query=query.not('status','in','(resolvido,cancelado)')
    const {data:page,error}=await query.order('opened_at',{ascending:false}).order('id',{ascending:true}).range(offset,offset+size-1)
    if(error)return {data,error}
    data.push(...(page??[]))
    if(!page||page.length<size)return {data,error:null}
  }
}
export type TicketListRow=Omit<Ticket,'checklist'|'events'>&{events?:Pick<Ev,'kind'|'detail'|'created_at'>[]}
export const LIST_SELECT='*, comments:ticket_comments(id,body,created_at,user_id), events:ticket_events(kind,detail,created_at)'
