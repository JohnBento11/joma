import {CLOSED,tz,type Ticket} from './tickets'
import type {Analysis} from './intelligence'
export function metrics(rows:Pick<Ticket,'status'|'opened_at'|'resolved_at'|'due_date'|'category'>[],today:string){
 const active=rows.filter(t=>!CLOSED.includes(t.status))
 const resolved=rows.filter(t=>t.status==='resolvido'&&t.resolved_at&&Number.isFinite(Date.parse(t.resolved_at))&&Date.parse(t.resolved_at)>=Date.parse(t.opened_at))
 const eligible=resolved.filter(t=>t.due_date)
 const onTime=eligible.filter(t=>new Date(t.resolved_at!).toLocaleDateString('en-CA',{timeZone:tz})<=t.due_date!).length
 const categories=new Map<string,number>()
 for(const t of rows){const key=t.category?.trim()||'Não classificado';categories.set(key,(categories.get(key)??0)+1)}
 return {total:rows.length,active:active.length,late:active.filter(t=>t.due_date&&t.due_date<today).length,resolved:resolved.length,eligible:eligible.length,onTime,rate:eligible.length?Math.round(onTime/eligible.length*100):null,avgHours:resolved.length?resolved.reduce((sum,t)=>sum+(Date.parse(t.resolved_at!)-Date.parse(t.opened_at))/3600000,0)/resolved.length:null,categories:[...categories].sort((a,b)=>b[1]-a[1]).slice(0,8)}
}
export function riskCounts(items:Analysis[]){return {critical:items.filter(a=>a.level==='critical').length,warning:items.filter(a=>a.level==='warning').length}}
export function pilotMetrics(rows:{manual_minutes:number;joma_minutes:number;validated_risk:boolean;prevented_delay:boolean}[]){
 return {samples:rows.length,minutes:rows.reduce((s,r)=>s+r.manual_minutes-r.joma_minutes,0),risks:rows.filter(r=>r.validated_risk).length,prevented:rows.filter(r=>r.prevented_delay&&r.validated_risk).length}
}
