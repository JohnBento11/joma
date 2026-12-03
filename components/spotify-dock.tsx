'use client'
import {useEffect,useState} from 'react'
import {Music2,ChevronDown,ChevronUp} from 'lucide-react'
import {getSpotify,setSpotify} from '@/lib/integration-actions'
const RE=/^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|album|track|episode|show|artist)\/([A-Za-z0-9]+)/
const embed=(u:string)=>{const m=RE.exec(u.trim());return m?`https://open.spotify.com/embed/${m[1]}/${m[2]}?utm_source=generator&theme=0`:null}
export default function Dock(){
  const [url,setUrl]=useState<string|null>(null),[open,setOpen]=useState(true),[edit,setEdit]=useState(false),[val,setVal]=useState(''),[err,setErr]=useState('')
  useEffect(()=>{try{if(localStorage.getItem('joma-dock')==='0')setOpen(false)}catch{};getSpotify().then(setUrl).catch(()=>{})},[])
  const toggle=()=>{const n=!open;setOpen(n);try{localStorage.setItem('joma-dock',n?'1':'0')}catch{}}
  const save=async(v:string|null)=>{setErr('');if(v&&!embed(v))return setErr('Link inválido. Use o link de compartilhar do Spotify.')
    const r=await setSpotify(v);if(!r.ok)return setErr(r.error??'Erro ao salvar.');setUrl(v?v.trim():null);setEdit(false);setVal('')}
  const src=url?embed(url):null
  return <div className="shrink-0 border-t border-line bg-surface/95">
    <div className="flex items-center gap-2 px-3 py-1.5 text-xs text-muted"><Music2 size={14}/><span className="flex-1">Spotify</span>
      <button onClick={()=>{setEdit(!edit);setErr('')}} className="rounded px-2 py-1 hover:text-text">{url?'Trocar':'Conectar'}</button>
      {src&&<button aria-label={open?'Recolher player':'Abrir player'} onClick={toggle} className="rounded p-1 hover:text-text">{open?<ChevronDown size={16}/>:<ChevronUp size={16}/>}</button>}</div>
    {edit&&<div className="space-y-2 border-t border-line p-3"><div className="flex gap-2"><input value={val} onChange={e=>setVal(e.target.value)} placeholder="Cole o link de uma playlist, álbum ou faixa" className="min-w-0 flex-1 rounded-lg border border-line bg-surface2 px-3 py-2 text-sm outline-none"/>
      <button onClick={()=>save(val)} className="rounded-lg bg-accent px-4 text-sm font-semibold text-bg">Salvar</button>{url&&<button onClick={()=>save(null)} className="rounded-lg border border-line px-3 text-sm">Remover</button>}</div>
      {err&&<p role="alert" className="text-xs text-red-400">{err}</p>}<p className="text-xs text-muted">No Spotify: Compartilhar → Copiar link. Entre na sua conta do Spotify neste navegador para ouvir as músicas inteiras; sem login o player toca só prévias.</p></div>}
    {src&&<div className={open?'px-2 pb-2':'h-0 overflow-hidden'}><iframe title="Spotify" src={src} width="100%" height="80" style={{border:0,borderRadius:12}} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy"/></div>}</div>
}
