'use client'
import {useCallback,useEffect,useRef,useState} from 'react'
import type {FormEvent} from 'react'
import {Music2,ChevronDown,ChevronUp,Play,Pause,SkipBack,SkipForward,Volume2,VolumeX,LogOut,Loader2,Search,Disc3} from 'lucide-react'

type SpotifyTrack={name:string;artists:{name:string}[];album:{images:{url:string}[];name:string}|null;duration_ms:number;uri:string}
type PlayerState={paused:boolean;position:number;duration:number;track_window:{current_track:SpotifyTrack|null}}
type SpotifyPlayer={
 addListener:(event:string,cb:(data:any)=>void)=>boolean
 connect:()=>Promise<boolean>;disconnect:()=>void
 getCurrentState:()=>Promise<PlayerState|null>
 togglePlay:()=>Promise<void>;nextTrack:()=>Promise<void>;previousTrack:()=>Promise<void>
 setVolume:(v:number)=>Promise<void>;seek:(ms:number)=>Promise<void>
}
declare global {interface Window {Spotify?:{Player:new(options:{name:string;getOAuthToken:(cb:(token:string)=>void)=>void;volume:number})=>SpotifyPlayer};onSpotifyWebPlaybackSDKReady?:()=>void}}
type Playlist={id:string;name:string;uri:string;images:{url:string}[];tracks:{total:number}}
type SearchTrack={id:string;name:string;uri:string;artists:{name:string}[];album:{name:string;images:{url:string}[]}|null}
type SearchPlaylist=Playlist

export default function Dock(){
 const [connected,setConnected]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState('')
 const [profile,setProfile]=useState(''),[playerReady,setPlayerReady]=useState(false),[deviceId,setDeviceId]=useState('')
 const [track,setTrack]=useState<SpotifyTrack|null>(null),[paused,setPaused]=useState(true),[position,setPosition]=useState(0),[duration,setDuration]=useState(0)
 const [volume,setVolumeState]=useState(0.7),[open,setOpen]=useState(true),[playlists,setPlaylists]=useState<Playlist[]>([]),[showLists,setShowLists]=useState(false)
 const [showSearch,setShowSearch]=useState(false),[searchQuery,setSearchQuery]=useState(''),[searching,setSearching]=useState(false),[searchTracks,setSearchTracks]=useState<SearchTrack[]>([]),[searchPlaylists,setSearchPlaylists]=useState<SearchPlaylist[]>([])
 const player=useRef<SpotifyPlayer|null>(null),tick=useRef<ReturnType<typeof setInterval>|null>(null)
 const getToken=useCallback(async()=>{const r=await fetch('/api/spotify/token',{cache:'no-store'});if(!r.ok)throw new Error('Não foi possível renovar a sessão Spotify.');const d=await r.json();if(!d.access_token)throw new Error('Conecte sua conta Spotify.');return d.access_token as string},[])
 const sync=useCallback(async()=>{if(!player.current)return;const s=await player.current.getCurrentState();if(!s)return;setTrack(s.track_window.current_track);setPaused(s.paused);setPosition(s.position);setDuration(s.duration)},[])
 const loadPlaylists=useCallback(async()=>{const r=await fetch('/api/spotify/playlists',{cache:'no-store'});const d=await r.json();if(!r.ok)throw new Error(d.error||'Falha ao carregar playlists.');setPlaylists(Array.isArray(d.items)?d.items.filter((p:Playlist|null)=>Boolean(p&&typeof p.uri==='string')):[])},[])
 const init=useCallback(async()=>{
  setLoading(true);setError('')
  try{
   const me=await fetch('/api/spotify/me',{cache:'no-store'});if(!me.ok){setConnected(false);setLoading(false);return}
   const user=await me.json();setProfile(user.display_name||user.id||'Spotify');setConnected(true)
   await loadPlaylists()
   if(!window.Spotify){await new Promise<void>((resolve,reject)=>{
    const existing=document.querySelector<HTMLScriptElement>('script[data-spotify-sdk]')
    if(existing){const started=Date.now();const check=()=>{if(window.Spotify){resolve();return}if(Date.now()-started>10000){reject(new Error('O SDK do Spotify não carregou.'));return}setTimeout(check,100)};check();return}
    const script=document.createElement('script');script.src='https://sdk.scdn.co/spotify-player.js';script.async=true;script.dataset.spotifySdk='1'
    script.onerror=()=>reject(new Error('Não foi possível carregar o SDK do Spotify.'))
    window.onSpotifyWebPlaybackSDKReady=()=>resolve();document.body.appendChild(script)
   })}
   const SpotifySDK=window.Spotify
   if(!SpotifySDK)throw new Error('SDK Spotify indisponível.')
   if(player.current)return
   const p=new SpotifySDK.Player({name:'JOMA',volume:0.7,getOAuthToken:async cb=>{try{cb(await getToken())}catch(e){setError(e instanceof Error?e.message:'Falha de autenticação')}}})
   p.addListener('ready',({device_id}:{device_id:string})=>{setDeviceId(device_id);setPlayerReady(true);setError('')})
   p.addListener('not_ready',()=>{setPlayerReady(false);setDeviceId('')})
   p.addListener('player_state_changed',(s:PlayerState|null)=>{if(!s)return;setTrack(s.track_window.current_track);setPaused(s.paused);setPosition(s.position);setDuration(s.duration)})
   p.addListener('initialization_error',({message}:any)=>setError(message))
   p.addListener('authentication_error',({message}:any)=>setError(message))
   p.addListener('account_error',()=>setError('O Spotify Web Playback SDK exige uma conta Premium.'))
   p.addListener('playback_error',({message}:any)=>setError(message))
   player.current=p
   const ok=await p.connect();if(!ok)throw new Error('Não foi possível conectar o dispositivo JOMA.')
  }catch(e){setError(e instanceof Error?e.message:'Erro ao conectar Spotify.')}finally{setLoading(false)}
 },[getToken,loadPlaylists])
 useEffect(()=>{const q=new URLSearchParams(location.search);if(q.get('spotify')==='connected'){history.replaceState({},'',location.pathname);void init()}else if(q.get('spotify')==='error'){setError('Não foi possível autorizar o Spotify. Verifique a conta autorizada e tente novamente.');history.replaceState({},'',location.pathname)}else{void fetch('/api/spotify/me',{cache:'no-store'}).then(r=>{if(r.ok)void init()}).catch(()=>{})}},[init])
 useEffect(()=>{if(tick.current)clearInterval(tick.current);if(!paused)tick.current=setInterval(()=>setPosition(p=>Math.min(p+1000,duration||p+1000)),1000);return()=>{if(tick.current)clearInterval(tick.current)}},[paused,duration])
 useEffect(()=>()=>{player.current?.disconnect()},[])
 const disconnect=async()=>{await fetch('/api/spotify/disconnect',{method:'POST'});player.current?.disconnect();player.current=null;setConnected(false);setPlayerReady(false);setDeviceId('');setTrack(null);setProfile('');setPlaylists([]);setError('')}
 const playUri=async(uri:string)=>{if(!deviceId){setError('O dispositivo JOMA ainda está conectando.');return}setError('');const r=await fetch('/api/spotify/play',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({device_id:deviceId,uri})});const d=await r.json();if(!r.ok)setError(d.error||'Não foi possível iniciar a reprodução.');else{setShowLists(false);setShowSearch(false)}}
 const searchSpotify=async(e:FormEvent<HTMLFormElement>)=>{e.preventDefault();const q=searchQuery.trim();if(q.length<2){setError('Digite pelo menos 2 caracteres para pesquisar.');return}setSearching(true);setError('');try{const r=await fetch('/api/spotify/search?q='+encodeURIComponent(q),{cache:'no-store'});const d=await r.json();if(!r.ok)throw new Error(d.error||'Falha na pesquisa Spotify.');setSearchTracks(Array.isArray(d.tracks)?d.tracks.filter((t:SearchTrack|null)=>Boolean(t&&typeof t.uri==='string')):[]);setSearchPlaylists(Array.isArray(d.playlists)?d.playlists.filter((p:SearchPlaylist|null)=>Boolean(p&&typeof p.uri==='string')):[])}catch(e){setError(e instanceof Error?e.message:'Não foi possível pesquisar.')}finally{setSearching(false)}}
 const fmt=(n:number)=>{const s=Math.floor(n/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
 return <div className="shrink-0 border-t border-line bg-surface">
  <div className="flex items-center gap-2 px-3 py-2 text-xs text-muted"><Music2 size={15}/><span className="flex-1 font-medium">Spotify {connected&&profile?'· '+profile:''}</span>
   {connected?<><button title="Pesquisar músicas" onClick={()=>{setShowSearch(v=>!v);setShowLists(false)}} className="rounded px-2 py-1 hover:text-text"><Search size={15}/></button><button title="Suas playlists" onClick={()=>{setShowLists(v=>!v);setShowSearch(false)}} className="rounded px-2 py-1 hover:text-text"><Disc3 size={15}/></button><button onClick={disconnect} title="Desconectar" className="rounded p-1 hover:text-text"><LogOut size={14}/></button></>:<button onClick={()=>{location.href='/api/spotify/connect'}} disabled={loading} className="rounded-md bg-accent px-3 py-1.5 font-semibold text-bg disabled:opacity-50">{loading?'Conectando…':'Conectar Spotify'}</button>}
   {connected&&<button aria-label={open?'Recolher player':'Abrir player'} onClick={()=>setOpen(v=>!v)} className="rounded p-1 hover:text-text">{open?<ChevronDown size={16}/>:<ChevronUp size={16}/>}</button>}
  </div>
  {error&&<div role="alert" className="border-t border-line px-3 py-2 text-xs text-red-400">{error}</div>}
  {showSearch&&connected&&<div className="max-h-80 overflow-y-auto border-t border-line p-3"><form onSubmit={searchSpotify} className="mb-3 flex gap-2"><input autoFocus value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} placeholder="Buscar música, artista ou playlist..." className="min-w-0 flex-1 rounded-lg border border-line bg-surface2 px-3 py-2 text-sm text-text outline-none focus:border-accent"/><button disabled={searching} className="rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-bg disabled:opacity-50">{searching?'Buscando…':'Buscar'}</button></form>{searchTracks.length===0&&searchPlaylists.length===0?<p className="text-xs text-muted">Pesquise no catálogo do Spotify para encontrar músicas e playlists.</p>:<><div className="mb-2 text-xs font-semibold">Músicas</div>{searchTracks.filter(Boolean).map((t,i)=><button key={t?.id||i} onClick={()=>void playUri(t.uri)} className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-surface2">{t?.album?.images?.[0]?.url?<img src={t.album.images[0].url} alt="" className="h-10 w-10 rounded object-cover"/>:<div className="h-10 w-10 rounded bg-surface2"/>}<span className="min-w-0 flex-1 truncate text-sm">{t.name}<span className="block truncate text-xs text-muted">{(t?.artists||[]).filter(Boolean).map(a=>a.name).join(', ')} · {t?.album?.name||'Single'}</span></span><Play size={14}/></button>)}{searchPlaylists.length>0&&<><div className="mb-2 mt-3 text-xs font-semibold">Playlists</div>{searchPlaylists.filter(Boolean).map((p,i)=><button key={p?.id||i} onClick={()=>void playUri(p.uri)} className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-surface2">{p?.images?.[0]?.url?<img src={p.images[0].url} alt="" className="h-10 w-10 rounded object-cover"/>:<div className="h-10 w-10 rounded bg-surface2"/>}<span className="min-w-0 flex-1 truncate text-sm">{p?.name||'Playlist'}<span className="block text-xs text-muted">Playlist · {p?.tracks?.total ?? 0} faixas</span></span><Play size={14}/></button>)}</>}</>}</div>}
  {showLists&&connected&&<div className="max-h-64 overflow-y-auto border-t border-line p-3"><div className="mb-2 flex items-center gap-2 text-xs font-semibold"><Search size={14}/>Suas playlists</div>{playlists.length?playlists.filter(Boolean).map((p,i)=><button key={p?.id||i} onClick={()=>void playUri(p.uri)} className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-surface2">{p?.images?.[0]?.url?<img src={p.images[0].url} alt="" className="h-9 w-9 rounded object-cover"/>:<div className="h-9 w-9 rounded bg-surface2"/>}<span className="min-w-0 flex-1 truncate text-sm">{p?.name||'Playlist'}<span className="block text-xs text-muted">{p?.tracks?.total ?? 0} faixas</span></span><Play size={14}/></button>):<p className="text-xs text-muted">Nenhuma playlist encontrada.</p>}</div>}
  {connected&&open&&<div className="border-t border-line px-3 py-2">
   {!playerReady?<div className="flex items-center gap-2 py-2 text-xs text-muted"><Loader2 size={14} className="animate-spin"/>Conectando dispositivo JOMA…</div>:<div className="flex flex-wrap items-center gap-3">
    {track?.album?.images?.[0]?.url?<img src={track.album?.images?.[0]?.url} alt="" className="h-11 w-11 rounded-md object-cover"/>:<div className="grid h-11 w-11 place-items-center rounded-md bg-surface2"><Music2 size={18}/></div>}
    <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{track?.name||'Nenhuma música tocando'}</p><p className="truncate text-xs text-muted">{track?.artists?.map(a=>a.name).join(', ')||'Escolha uma playlist'}</p></div>
    <div className="flex items-center gap-2"><button title="Anterior" onClick={()=>player.current?.previousTrack()} className="rounded p-2 hover:bg-surface2"><SkipBack size={17}/></button><button title={paused?'Reproduzir':'Pausar'} onClick={()=>player.current?.togglePlay()} className="rounded-full bg-accent p-2 text-bg"><span>{paused?<Play size={17}/>:<Pause size={17}/>}</span></button><button title="Próxima" onClick={()=>player.current?.nextTrack()} className="rounded p-2 hover:bg-surface2"><SkipForward size={17}/></button></div>
    <div className="hidden items-center gap-2 sm:flex"><Volume2 size={15}/><input aria-label="Volume" type="range" min="0" max="1" step=".01" value={volume} onChange={e=>{const v=Number(e.target.value);setVolumeState(v);void player.current?.setVolume(v)}} className="w-20 accent-white"/></div>
   </div>}
   {playerReady&&track&&<div className="mt-2 flex items-center gap-2 text-[10px] text-muted"><span>{fmt(position)}</span><input aria-label="Progresso da música" type="range" min="0" max={duration||1} value={Math.min(position,duration||1)} onChange={e=>{const v=Number(e.target.value);setPosition(v);void player.current?.seek(v)}} className="min-w-0 flex-1 accent-white"/><span>{fmt(duration)}</span></div>}
   <div className="mt-1 text-[10px] text-muted">{deviceId?'Dispositivo JOMA conectado · Spotify Connect':'Aguardando dispositivo'}</div>
  </div>}
  {!connected&&<p className="px-3 pb-2 text-[11px] text-muted">Conecte sua conta Premium para controlar a reprodução pelo JOMA.</p>}
 </div>
}
