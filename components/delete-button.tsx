'use client'
import {useTransition} from 'react'
import {Trash2} from 'lucide-react'

export default function DeleteButton({id,label='item',action,className=''}:{id:string;label?:string;action:(id:string)=>Promise<unknown>;className?:string}){
  const [pending,start]=useTransition()
  return <button type="button" disabled={pending} onClick={()=>{
    if(!window.confirm(`Excluir definitivamente este(a) ${label}? Essa ação não poderá ser desfeita.`))return
    start(()=>{void action(id)})
  }} className={`inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 px-3 py-1.5 text-xs text-red-300 transition hover:border-red-400/60 hover:bg-red-500/10 disabled:opacity-50 ${className}`}>
    <Trash2 size={14}/>{pending?'Excluindo…':'Excluir'}
  </button>
}
