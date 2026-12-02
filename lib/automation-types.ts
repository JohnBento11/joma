import {PRIO} from '@/lib/tickets'
export const TRIG:Record<string,{l:(n:number|null)=>string;unit:string|null;def:number|null}>={
  ticket_due_within:{l:n=>`um chamado estiver a até ${n??24} h do vencimento`,unit:'horas',def:24},
  ticket_stale:{l:n=>`um chamado ficar ${n??3} dia(s) sem atualização`,unit:'dias',def:3},
  ticket_overdue:{l:()=>'um chamado estiver atrasado',unit:null,def:null}}
export const ACT:Record<string,(v:string|null)=>string>={
  mark_urgent:()=>'destacar como urgente',mark_review:()=>'sugerir revisão do chamado',set_priority:v=>`mudar a prioridade para ${PRIO[v??'alta']}`}
export type Rule={id:string;name:string;trigger_kind:string;trigger_value:number|null;action_kind:string;action_value:string|null;active:boolean;hits:number;last_run_at:string|null}
export const sentence=(r:Pick<Rule,'trigger_kind'|'trigger_value'|'action_kind'|'action_value'>)=>`${TRIG[r.trigger_kind].l(r.trigger_value)} → ${ACT[r.action_kind](r.action_value)}`
