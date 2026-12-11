'use client'
import {useState} from 'react'
type Step={acao?:string;como_fazer?:string;se_der_certo?:string;se_der_errado?:string}
type Insight={hipotese?:string;evidencia?:string;como_confirmar?:string}
type Result={resumo?:string;fatos?:string[];entrelinhas?:Insight[];perguntas?:string[];passos?:Step[];risco?:string;encaminhamento?:string}
export default function GeminiTicketAnalysis({ticketId}:{ticketId:string}){
 const [agreed,setAgreed]=useState(false)
 const [loading,setLoading]=useState(false)
 const [error,setError]=useState('')
 const [result,setResult]=useState<Result|null>(null)
 async function run(){
  if(!agreed||loading)return
  setLoading(true);setError('')
  try{
   const r=await fetch('/api/gemini/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ticketId,confirmed:true}),cache:'no-store'})
   const j=await r.json()
   if(!r.ok)throw new Error(j.error||'Falha ao analisar')
   setResult(j.analysis)
  }catch(e){setError(e instanceof Error?e.message:'Falha na análise')}finally{setLoading(false)}
 }
 return <section className="rounded-xl border border-line bg-surface p-4 space-y-3">
  <div><h3 className="text-base font-semibold">Investigação profunda com Gemini</h3><p className="mt-1 text-sm text-muted">Leia as entrelinhas do chamado e receba ações práticas. A análise só acontece quando você autorizar.</p></div>
  <label className="flex items-start gap-2 text-xs text-muted"><input type="checkbox" className="mt-0.5" checked={agreed} onChange={e=>setAgreed(e.target.checked)}/><span>Confirmo que tenho autorização para enviar o conteúdo deste chamado ao Google Gemini. A descrição, histórico e comentários podem conter informações internas; revise os dados antes de autorizar.</span></label>
  <button type="button" disabled={!agreed||loading} onClick={run} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{loading?'Investigando…':result?'Analisar novamente':'Investigar chamado com Gemini'}</button>
  {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}
  {result&&<div className="space-y-4 border-t border-line pt-3 text-sm">
   <div><h4 className="font-semibold">O que está acontecendo</h4><p className="mt-1">{result.resumo}</p></div>
   {!!result.fatos?.length&&<div><h4 className="font-semibold">O que o chamado confirma</h4><ul className="mt-1 list-disc space-y-1 pl-5">{result.fatos.map((v,i)=><li key={i}>{v}</li>)}</ul></div>}
   {!!result.entrelinhas?.length&&<div><h4 className="font-semibold">O que pode estar passando despercebido</h4><div className="mt-2 space-y-2">{result.entrelinhas.map((v,i)=><div key={i} className="rounded-lg bg-surface2 p-3"><p className="font-semibold">{v.hipotese}</p><p className="mt-1">Indício: {v.evidencia}</p><p className="mt-1">Como conferir: {v.como_confirmar}</p></div>)}</div></div>}
   {!!result.passos?.length&&<div><h4 className="font-semibold">O que fazer, passo a passo</h4><ol className="mt-2 list-decimal space-y-3 pl-5">{result.passos.map((v,i)=><li key={i}><strong>{v.acao}</strong><p>Como: {v.como_fazer}</p><p>Se funcionar: {v.se_der_certo}</p><p>Se não funcionar: {v.se_der_errado}</p></li>)}</ol></div>}
   {!!result.perguntas?.length&&<div><h4 className="font-semibold">O que falta descobrir</h4><ul className="mt-1 list-disc space-y-1 pl-5">{result.perguntas.map((v,i)=><li key={i}>{v}</li>)}</ul></div>}
   {result.risco&&<p><strong>Risco:</strong> {result.risco}</p>}
   {result.encaminhamento&&<p><strong>Se precisar encaminhar:</strong> {result.encaminhamento}</p>}
   <p className="text-xs text-muted">Hipóteses geradas por IA precisam de validação. Nenhuma ação foi executada automaticamente.</p>
  </div>}
 </section>
}
