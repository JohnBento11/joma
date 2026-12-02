import {createHash,randomBytes} from 'node:crypto'
import type {NextRequest,NextResponse} from 'next/server'

export const SPOTIFY_SCOPES=[
  'streaming','user-read-email','user-read-private','user-read-playback-state',
  'user-modify-playback-state','user-read-currently-playing',
  'playlist-read-private','playlist-read-collaborative'
].join(' ')

export function spotifyConfig(){
  const clientId=process.env.SPOTIFY_CLIENT_ID
  if(!clientId) throw new Error('SPOTIFY_CLIENT_ID não configurado na Vercel.')
  const redirectUri=process.env.SPOTIFY_REDIRECT_URI || 'https://joma-seven.vercel.app/api/spotify/callback'
  return {clientId,redirectUri}
}
export function randomVerifier(){return randomBytes(64).toString('base64url')}
export function challengeFor(verifier:string){return createHash('sha256').update(verifier).digest('base64url')}
export function cookieOptions(maxAge:number){
  return {httpOnly:true as const,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/',maxAge}
}
export function clearSpotifyCookies(res:NextResponse){
  for(const name of ['joma_spotify_access','joma_spotify_refresh','joma_spotify_exp','joma_spotify_state','joma_spotify_verifier'])
    res.cookies.set(name,'',{...cookieOptions(0),maxAge:0})
}
export async function getSpotifyAccessToken(req:NextRequest,res:NextResponse):Promise<string|null>{
  const access=req.cookies.get('joma_spotify_access')?.value
  const exp=Number(req.cookies.get('joma_spotify_exp')?.value||0)
  if(access&&exp>Date.now()+60_000)return access
  const refresh=req.cookies.get('joma_spotify_refresh')?.value
  if(!refresh)return null
  const {clientId}=spotifyConfig()
  const body=new URLSearchParams({grant_type:'refresh_token',refresh_token:refresh,client_id:clientId})
  const response=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body,cache:'no-store'})
  if(!response.ok){clearSpotifyCookies(res);return null}
  const data=await response.json() as {access_token:string;expires_in:number;refresh_token?:string}
  res.cookies.set('joma_spotify_access',data.access_token,cookieOptions(data.expires_in))
  res.cookies.set('joma_spotify_exp',String(Date.now()+data.expires_in*1000),cookieOptions(data.expires_in))
  if(data.refresh_token)res.cookies.set('joma_spotify_refresh',data.refresh_token,cookieOptions(60*60*24*180))
  return data.access_token
}
export function spotifyErrorMessage(status:number){
  if(status===401)return 'Sua sessão Spotify expirou. Conecte novamente.'
  if(status===403)return 'O Spotify não permitiu esta ação. Confira o Premium, o usuário autorizado e as permissões do aplicativo.'
  if(status===404)return 'Nenhum dispositivo Spotify ativo foi encontrado. Abra o JOMA e selecione-o no Spotify Connect.'
  return 'Não foi possível concluir a ação no Spotify. Tente novamente.'
}
