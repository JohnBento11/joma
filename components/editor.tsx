'use client'
import {useEffect,useRef,useState} from 'react'
import {savePage} from '@/lib/study-actions'
const Btn=({l,t,run,cls=''}:{l:string;t:string;run:()=>void;cls?:string})=>
  <button type="button" title={t} onMouseDown={e=>{e.preventDefault();run()}} className={`min-w-9 rounded-md px-2 py-1.5 text-sm text-muted hover:bg-surface2 hover:text-text ${cls}`}>{l}</button>
export default function Editor({id,title,html}:{id:string;title:string;html:string}){
  const box=useRef<HTMLDivElement>(null),tit=useRef<HTMLInputElement>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null)
  const snap=useRef({t:title,h:html})
  const [st,setSt]=useState<'ok'|'saving'|'err'>('ok');const [msg,setMsg]=useState('')
  useEffect(()=>{if(box.current)box.current.innerHTML=html},[])
  useEffect(()=>()=>{if(timer.current){clearTimeout(timer.current);void savePage(id,snap.current.t,snap.current.h)}},[id])
  const grab=()=>{snap.current={t:tit.current?.value??'',h:box.current?.innerHTML??''}}
  const flush=async()=>{if(timer.current){clearTimeout(timer.current);timer.current=null};grab();setSt('saving')
    const r=await savePage(id,snap.current.t,snap.current.h);setSt(r.ok?'ok':'err');setMsg(r.error??'')}
  const queue=()=>{grab();setSt('saving');if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(flush,900)}
  const cmd=(c:string,v?:string)=>{box.current?.focus();document.execCommand(c,false,v);queue()}
  const ask=(q:string,c:string)=>{const u=window.prompt(q);if(u)cmd(c,u)}
  const tbl='<table><tbody>'+'<tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>'.repeat(3)+'</tbody></table><p><br></p>'
  return <div className="space-y-3">
    <div className="flex items-center gap-3"><input ref={tit} defaultValue={title} onInput={queue} onBlur={flush} placeholder="Título da página" className="min-w-0 flex-1 bg-transparent text-2xl font-semibold tracking-tight outline-none"/>
      <span role="status" className={`shrink-0 text-xs ${st==='err'?'text-red-400':'text-muted'}`}>{st==='saving'?'Salvando…':st==='err'?`Erro: ${msg}`:'Salvo'}</span></div>
    <div className="sticky top-0 z-10 flex flex-wrap gap-0.5 rounded-lg border border-line bg-surface p-1">
      <Btn l="H1" t="Título" run={()=>cmd('formatBlock','h1')}/><Btn l="H2" t="Subtítulo" run={()=>cmd('formatBlock','h2')}/><Btn l="¶" t="Parágrafo" run={()=>cmd('formatBlock','p')}/>
      <Btn l="B" t="Negrito" cls="font-bold" run={()=>cmd('bold')}/><Btn l="I" t="Itálico" cls="italic" run={()=>cmd('italic')}/>
      <Btn l="• Lista" t="Lista" run={()=>cmd('insertUnorderedList')}/><Btn l="1. Lista" t="Lista numerada" run={()=>cmd('insertOrderedList')}/>
      <Btn l="☐ Tarefas" t="Checklist" run={()=>cmd('insertHTML','<ul class="chk"><li>Item</li></ul>')}/>
      <Btn l="</>" t="Código" run={()=>cmd('formatBlock','pre')}/><Btn l="“ ”" t="Citação" run={()=>cmd('formatBlock','blockquote')}/>
      <Btn l="Link" t="Link" run={()=>ask('Endereço do link (https://…)','createLink')}/><Btn l="Imagem" t="Imagem por endereço" run={()=>ask('Endereço da imagem (https://…)','insertImage')}/>
      <Btn l="Tabela" t="Tabela 3x3" run={()=>cmd('insertHTML',tbl)}/>
      <Btn l="Destaque" t="Destacar texto" run={()=>cmd('insertHTML','<mark>'+(window.getSelection()?.toString()||'destaque')+'</mark>')}/><Btn l="—" t="Divisória" run={()=>cmd('insertHorizontalRule')}/></div>
    <div ref={box} contentEditable suppressContentEditableWarning spellCheck onInput={queue} onBlur={flush}
      onClick={e=>{const li=(e.target as HTMLElement).closest('ul.chk > li');if(li&&e.clientX-li.getBoundingClientRect().left<28){li.classList.toggle('done');queue()}}}
      className="rich min-h-[55vh] rounded-xl border border-line bg-surface p-4 text-[15px] leading-relaxed outline-none focus:border-muted"/></div>
}
