'use server'
import {createClient} from '@/lib/supabase/server'
const RE=/^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|album|track|episode|show|artist)\/[A-Za-z0-9]+/
export async function getSpotify():Promise<string|null>{
  const sb=await createClient();const {data:{user}}=await sb.auth.getUser();if(!user)return null
  const {data}=await sb.from('user_settings').select('spotify_url').eq('owner_id',user.id).maybeSingle()
  return ((data as {spotify_url:string|null}|null)?.spotify_url)??null
}
export async function setSpotify(url:string|null):Promise<{ok:boolean;error?:string}>{
  const sb=await createClient();const {data:{user}}=await sb.auth.getUser();if(!user)return {ok:false,error:'Sessão expirada.'}
  if(url&&!RE.test(url.trim()))return {ok:false,error:'Cole um link do Spotify (playlist, álbum, faixa ou podcast).'}
  const {error}=await sb.from('user_settings').upsert({owner_id:user.id,spotify_url:url?url.trim():null,updated_at:new Date().toISOString()},{onConflict:'owner_id'})
  return error?{ok:false,error:error.message}:{ok:true}
}
