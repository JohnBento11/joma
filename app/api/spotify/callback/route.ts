import {NextRequest,NextResponse} from 'next/server'
import {cookieOptions,spotifyConfig,clearSpotifyCookies} from '@/lib/spotify-auth'
export const dynamic='force-dynamic'
export async function GET(req:NextRequest){
  const target=new URL('/corp',req.url)
  const error=req.nextUrl.searchParams.get('error'),code=req.nextUrl.searchParams.get('code')
  const state=req.nextUrl.searchParams.get('state'),saved=req.cookies.get('joma_spotify_state')?.value
  const verifier=req.cookies.get('joma_spotify_verifier')?.value
  if(error||!code||!state||!saved||state!==saved||!verifier){
    target.searchParams.set('spotify','error');target.searchParams.set('reason',error||'invalid_state')
    const res=NextResponse.redirect(target);clearSpotifyCookies(res);return res
  }
  try{
    const {clientId,redirectUri}=spotifyConfig()
    const body=new URLSearchParams({client_id:clientId,grant_type:'authorization_code',code,redirect_uri:redirectUri,code_verifier:verifier})
    const tokenRes=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body,cache:'no-store'})
    if(!tokenRes.ok)throw new Error('Spotify token exchange failed')
    const token=await tokenRes.json() as {access_token:string;refresh_token:string;expires_in:number}
    target.searchParams.set('spotify','connected')
    const res=NextResponse.redirect(target)
    res.cookies.set('joma_spotify_access',token.access_token,cookieOptions(token.expires_in))
    res.cookies.set('joma_spotify_refresh',token.refresh_token,cookieOptions(60*60*24*180))
    res.cookies.set('joma_spotify_exp',String(Date.now()+token.expires_in*1000),cookieOptions(token.expires_in))
    res.cookies.set('joma_spotify_state','',{...cookieOptions(0),maxAge:0})
    res.cookies.set('joma_spotify_verifier','',{...cookieOptions(0),maxAge:0})
    return res
  }catch{
    target.searchParams.set('spotify','error');target.searchParams.set('reason','token_exchange')
    const res=NextResponse.redirect(target);clearSpotifyCookies(res);return res
  }
}
