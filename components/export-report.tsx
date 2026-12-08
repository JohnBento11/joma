'use client'
import {Download,Printer} from 'lucide-react'
import {reportXlsx} from '@/lib/report-xlsx'
export default function ExportReport({rows,date}:{rows:[string,string|number][];date:string}){
 function excel(){
  const bytes=reportXlsx(rows,date);const buffer=new ArrayBuffer(bytes.length);new Uint8Array(buffer).set(bytes)
  const url=URL.createObjectURL(new Blob([buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));const a=document.createElement('a');a.href=url;a.download='JOMA-relatorio-'+date+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 return <div className="enterprise-no-print flex flex-wrap gap-2"><button onClick={excel} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm"><Download size={16}/> Excel</button><button onClick={()=>window.print()} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm"><Printer size={16}/> PDF / imprimir</button></div>
}
