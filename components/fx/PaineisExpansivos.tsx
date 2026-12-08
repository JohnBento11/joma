'use client'
import {useState} from 'react'
type Item={titulo:string;texto?:string}
export default function PaineisExpansivos({itens}:{itens:Item[]}){
  const [aberto,setAberto]=useState(0)
  return <div className="flex h-44 w-full gap-2 sm:h-52" role="list">
    {itens.map((it,i)=>{
      const on=i===aberto
      return <button key={it.titulo} type="button" role="listitem" aria-expanded={on}
        onClick={()=>setAberto(i)} onMouseEnter={()=>setAberto(i)} onFocus={()=>setAberto(i)}
        className="flex flex-col justify-end overflow-hidden rounded-xl border border-line p-4 text-left"
        style={{flex:on?3:1,transition:'flex .55s cubic-bezier(.16,1,.3,1),background .4s',
          background:on?'linear-gradient(160deg,#0B6B73,#183746)':'linear-gradient(160deg,#FFFFFF,#EAF1F4)'}}>
        <span className="whitespace-nowrap text-sm font-semibold" style={{color:on?'#fff':'var(--muted)'}}>{it.titulo}</span>
        {it.texto&&<span className="mt-1 whitespace-nowrap text-xs text-white/75"
          style={{opacity:on?1:0,transition:'opacity .4s'}}>{it.texto}</span>}
      </button>
    })}
  </div>
}
