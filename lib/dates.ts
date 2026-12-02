import {tz} from '@/lib/tickets'
export const dayOf=(iso:string)=>new Date(iso).toLocaleDateString('en-CA',{timeZone:tz})
export const hhmm=(iso:string)=>new Date(iso).toLocaleTimeString('pt-BR',{timeZone:tz,hour:'2-digit',minute:'2-digit'})
export const dow=(d:string)=>new Date(d+'T12:00:00Z').getUTCDay()
export function shiftMonth(d:string,n:number){const x=new Date(d.slice(0,7)+'-01T12:00:00Z');x.setUTCMonth(x.getUTCMonth()+n);return x.toISOString().slice(0,10)}
export const toIso=(local:string)=>new Date(local+':00-03:00').toISOString()
export const fmtHours=(s:number)=>(s/3600).toFixed(1).replace('.',',')+' h'
export const fmtDur=(s:number)=>{const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?`${h} h ${m} min`:`${m} min`}
