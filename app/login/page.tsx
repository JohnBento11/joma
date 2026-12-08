'use client'
import Link from 'next/link'
import {ArrowLeft} from 'lucide-react'
import {useState} from 'react'
import {useRouter} from 'next/navigation'
import {createClient} from '@/lib/supabase/client'
export default function Login(){
  const r=useRouter();const [email,setEmail]=useState('');const [pw,setPw]=useState('');const [err,setErr]=useState('');const [busy,setBusy]=useState(false)
  async function go(mode:'in'|'up'){
    setBusy(true);setErr('');const sb=createClient()
    const {error}=mode==='in'?await sb.auth.signInWithPassword({email,password:pw}):await sb.auth.signUp({email,password:pw})
    setBusy(false)
    if(error)return setErr(error.message)
    r.push('/corp');r.refresh()
  }
  const inp='w-full rounded-lg border border-line bg-surface2 px-3 py-2.5 text-sm outline-none focus:border-muted'
  return <main className="grid min-h-dvh place-items-center p-6"><div className="w-full max-w-sm">
    <Link href="/" className="mb-5 inline-flex items-center gap-2 text-sm text-muted hover:text-accent"><ArrowLeft size={16}/> Voltar à apresentação</Link>
    <h1 className="text-4xl font-semibold tracking-tight">JOMA</h1>
    <p className="mb-8 mt-1 text-sm text-muted">Seu ambiente de trabalho inteligente</p>
    <div className="space-y-3">
      <input className={inp} type="email" placeholder="E-mail" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/>
      <input className={inp} type="password" placeholder="Senha (mín. 6 caracteres)" value={pw} onChange={e=>setPw(e.target.value)} autoComplete="current-password" onKeyDown={e=>e.key==='Enter'&&go('in')}/>
      {err&&<p role="alert" className="text-sm text-red-400">{err}</p>}
      <button disabled={busy} onClick={()=>go('in')} className="w-full rounded-lg bg-accent py-2.5 text-sm font-semibold text-bg transition active:scale-[.98] disabled:opacity-50">{busy?'Entrando…':'Entrar'}</button>
      <button disabled={busy} onClick={()=>go('up')} className="w-full py-2 text-sm text-muted hover:text-text">Criar conta</button>
    </div></div></main>
}
