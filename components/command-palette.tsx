'use client'
import {useEffect,useRef,useState} from 'react'
import {useRouter} from 'next/navigation'
import {searchAll,quickTask,quickNote} from '@/lib/palette-actions'
import type {Hit} from '@/lib/palette-types'
type Cmd={id:string;label:string;sub?:string;href?:string;run?:()=>Promise<{ok:boolean;error?:string}>}
export default function Palette({env,open,onClose,nav}:{env:string;open:boolean;onClose:()=>void;nav:{href:string;label:string}[]}){
  const r=useRouter(),inp=useRef<HTMLInputElement>(null)
  const [q,setQ]=useState(''),[hits,setHits]=useState<Hit[]>([]),[i,setI]=useState(0),[msg,setMsg]=useState('')
  useEffect(()=>{if(open){setQ('');setHits([]);setI(0);setMsg('');setTimeout(()=>inp.current?.focus(),30)}},[open])
  useEffect(()=>{if(!open)return;const s=q.trim();if(s.length<2){setHits([]);return}
    const t=setTimeout(async()=>{try{setHits(await searchAll(env,s))}catch{setHits([])}},200);return()=>clearTimeout(t)},[q,env,open])
  const s=q.trim()
  const make:Cmd[]=!s?[]:env==='corp'?[{id:'nt',label:`Criar chamado “${s}”`,href:'/corp/chamados?novo='+encodeURIComponent(s)},{id:'nk',label:`Criar tarefa “${s}”`,run:()=>quickTask('corp',s)}]:[{id:'nk',label:`Criar tarefa “${s}”`,run:()=>quickTask('pessoal',s)},{id:'nn',label:`Criar post-it “${s}”`,run:()=>quickNote(s)}]
  const cmds:Cmd[]=[...make,...nav.filter(n=>!s||n.label.toLowerCase().includes(s.toLowerCase())).map(n=>({id:n.href,label:'Ir para '+n.label,href:n.href})),...hits.map(h=>({id:'h'+h.href+h.label,label:h.label,sub:h.sub,href:h.href}))]
  const at=Math.min(i,Math.max(0,cmds.length-1))
  const exec=async(c?:Cmd)=>{if(!c)return;if(c.href){r.push(c.href);onClose();return}
    if(c.run){const x=await c.run();if(x.ok){r.refresh();onClose()}else setMsg(x.error??'Erro.')}}
  if(!open)return null
  return <div className="fixed inset-0 z-[60] bg-black/60 p-4 pt-[12vh]" onClick={onClose}>
    <div role="dialog" aria-label="Central de comandos" onClick={e=>e.stopPropagation()} className="mx-auto max-w-xl overflow-hidden rounded-xl border border-line bg-surface shadow-2xl">
      <input ref={inp} value={q} onChange={e=>{setQ(e.target.value);setI(0)}} placeholder={env==='corp'?'Buscar chamados e tarefas, ou digite para criar…':'Buscar páginas, metas, livros, ou digite para criar…'}
        onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();setI(Math.min(at+1,cmds.length-1))}else if(e.key==='ArrowUp'){e.preventDefault();setI(Math.max(at-1,0))}else if(e.key==='Enter')void exec(cmds[at]);else if(e.key==='Escape')onClose()}}
        className="w-full border-b border-line bg-transparent px-4 py-3.5 text-base outline-none"/>
      {msg&&<p role="alert" className="px-4 py-2 text-sm text-red-400">{msg}</p>}
      <ul className="max-h-[50vh] overflow-y-auto p-1.5">{cmds.map((c,k)=><li key={c.id}><button onMouseEnter={()=>setI(k)} onClick={()=>void exec(c)} className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm ${k===at?'bg-surface2':''}`}><span className="truncate">{c.label}</span>{c.sub&&<span className="shrink-0 text-xs text-muted">{c.sub}</span>}</button></li>)}
        {cmds.length===0&&<li className="px-3 py-3 text-sm text-muted">Nada encontrado.</li>}</ul>
      <p className="border-t border-line px-4 py-2 text-xs text-muted">↑↓ navegar · Enter selecionar · Esc fechar</p></div></div>
}
