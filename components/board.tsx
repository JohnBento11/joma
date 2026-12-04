'use client'
import {useState} from 'react'
import {Pin,Trash2,ListTodo} from 'lucide-react'
import {createNote,updateNote,moveNote,deleteNote,noteToTask} from '@/lib/study-actions'
import {COLORS,type Edit,type Note} from '@/lib/study-types'
export default function Board({initial,subjects}:{initial:Note[];subjects:{id:string;name:string}[]}){
  const [notes,setNotes]=useState<Note[]>(initial),[q,setQ]=useState(''),[msg,setMsg]=useState('')
  const patch=(id:string,p:Partial<Note>)=>setNotes(a=>a.map(n=>n.id===id?{...n,...p}:n))
  const save=async(id:string,p:Edit)=>{patch(id,p);const r=await updateNote(id,p);if(!r.ok)setMsg(r.error??'Erro ao salvar.')}
  const add=async()=>{const i=notes.length;const r=await createNote({x:16+(i%4)*276,y:16+Math.floor(i/4)*236});if(r.ok&&r.note){const nn=r.note;setNotes(a=>[nn,...a]);setMsg('')}else setMsg(r.error??'Erro ao criar.')}
  const del=async(id:string)=>{if(!window.confirm('Excluir este post-it definitivamente? Essa ação não poderá ser desfeita.'))return;const r=await deleteNote(id);if(r.ok)setNotes(a=>a.filter(n=>n.id!==id));else setMsg(r.error??'Erro ao excluir.')}
  const persist=async(id:string,x:number,y:number,w:number,h:number)=>{const r=await moveNote(id,x,y,w,h);if(!r.ok)setMsg(r.error??'Erro ao mover.')}
  const drag=(e:React.PointerEvent,n:Note)=>{
    if(window.innerWidth<768)return
    const el=e.currentTarget as HTMLElement;el.setPointerCapture(e.pointerId)
    const sx=e.clientX,sy=e.clientY;let nx=n.x,ny=n.y
    const mv=(ev:PointerEvent)=>{nx=Math.max(0,n.x+ev.clientX-sx);ny=Math.max(0,n.y+ev.clientY-sy);patch(n.id,{x:nx,y:ny})}
    const up=()=>{el.removeEventListener('pointermove',mv);el.removeEventListener('pointerup',up);if(nx!==n.x||ny!==n.y)void persist(n.id,nx,ny,n.w,n.h)}
    el.addEventListener('pointermove',mv);el.addEventListener('pointerup',up)}
  const s=q.trim().toLowerCase()
  const shown=notes.filter(n=>!s||n.body.toLowerCase().includes(s)||n.tags.join(' ').toLowerCase().includes(s)).sort((a,b)=>Number(b.pinned)-Number(a.pinned))
  return <div className="space-y-3">
    <div className="flex flex-wrap gap-2"><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Pesquisar texto ou etiqueta" className="min-w-48 flex-1 rounded-lg border border-line bg-surface px-3 py-2.5 text-sm outline-none focus:border-muted"/>
      <button onClick={add} className="rounded-lg bg-accent px-5 text-sm font-semibold text-bg active:scale-[.97]">Novo post-it</button></div>
    {msg&&<p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{msg}</p>}
    {notes.length===0&&<p className="rounded-xl border border-line bg-surface p-6 text-sm text-muted">Nenhum post-it ainda. Toque em “Novo post-it”.</p>}
    <div className="flex flex-col gap-3 md:relative md:block md:h-[75vh] md:overflow-auto md:rounded-xl md:border md:border-line md:bg-surface/40">
      {shown.map(n=><div key={n.id} style={{'--x':n.x+'px','--y':n.y+'px','--w':n.w+'px','--h':n.h+'px',background:COLORS[n.color]??COLORS.stone} as React.CSSProperties}
        onMouseUp={e=>{if(window.innerWidth<768)return;const el=e.currentTarget;if(Math.abs(el.offsetWidth-n.w)>3||Math.abs(el.offsetHeight-n.h)>3){patch(n.id,{w:el.offsetWidth,h:el.offsetHeight});void persist(n.id,n.x,n.y,el.offsetWidth,el.offsetHeight)}}}
        className="flex min-h-44 flex-col overflow-hidden rounded-xl border border-line shadow-lg md:absolute md:left-[var(--x)] md:top-[var(--y)] md:h-[var(--h)] md:w-[var(--w)] md:resize">
        <div onPointerDown={e=>drag(e,n)} className="flex items-center justify-between gap-1 px-2 py-1.5 md:cursor-grab md:touch-none">
          <div className="flex gap-1.5" onPointerDown={e=>e.stopPropagation()}>{Object.entries(COLORS).map(([k,c])=><button key={k} aria-label={'Cor '+k} onClick={()=>save(n.id,{color:k})} style={{background:c}} className={`size-4 rounded-full border ${n.color===k?'border-text':'border-line'}`}/>)}</div>
          <div className="flex gap-1" onPointerDown={e=>e.stopPropagation()}>
            <button aria-label="Fixar" onClick={()=>save(n.id,{pinned:!n.pinned})} className={`rounded p-1.5 ${n.pinned?'text-text':'text-muted'}`}><Pin size={15}/></button>
            <button aria-label="Transformar em tarefa" title="Transformar em tarefa" onClick={async()=>{const r=await noteToTask(n.id);setMsg(r.ok?'Tarefa criada no ambiente Pessoal.':r.error??'Erro.')}} className="rounded p-1.5 text-muted"><ListTodo size={15}/></button>
            <button aria-label="Excluir" onClick={()=>del(n.id)} className="rounded p-1.5 text-muted hover:text-red-400"><Trash2 size={15}/></button></div></div>
        <textarea defaultValue={n.body} onBlur={e=>{if(e.target.value!==n.body)void save(n.id,{body:e.target.value})}} placeholder="Escreva…" className="min-h-20 flex-1 resize-none bg-transparent px-3 py-1 text-sm outline-none"/>
        <div className="flex gap-1.5 px-2 pb-2">
          <input defaultValue={n.tags.join(', ')} onBlur={e=>void save(n.id,{tags:e.target.value.split(',').map(t=>t.trim()).filter(Boolean)})} placeholder="etiquetas" className="min-w-0 flex-1 rounded bg-black/20 px-2 py-1 text-xs outline-none"/>
          <select value={n.subject_id??''} onChange={e=>void save(n.id,{subject_id:e.target.value||null})} className="w-24 rounded bg-black/20 px-1 py-1 text-xs outline-none"><option value="">Sem matéria</option>{subjects.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></div></div>)}</div></div>
}
