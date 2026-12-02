import {NextRequest,NextResponse} from 'next/server'
import {cookieOptions,spotifyConfig,clearSpotifyCookies} from '@/lib/spotify-auth'
export const dynamic='force-dynamic'
export async function GET(req:NextRequest){
  const base=new URL('/corp',req.url)
  const error=req.nextUrl.searchParams.get('error')
  const code=req.nextUrl.searchParams.get('code')
  const state=req.nextUrl.searchParams.get('state')
  const savedState=req.cookies.get('joma_spotify_state')?.value
  const verifier=req.cookies.get('joma_spotify_verifier')?.value
  if(error||!code||!state||!savedState||state!==savedState||!verifier){
    base.searchParams.set('spotify','error');base.searchParams.set('reason',error||'invalid_state')
    const res=NextResponse.redirect(base);clearSpotifyCookies(res);return res
  }
  try{
    const {clientId,redirectUri}=spotifyConfig()
    const body=new URLSearchParams({client_id:clientId,grant_type:'authorization_code',code,redirect_uri:redirectUri,code_verifier:verifier})
    const tokenRes=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body,cache:'no-store'})
    if(!tokenRes.ok)throw new Error('Spotify recusou a troca do código de autorização.')
    const token=await tokenRes.json() as {access_token:string;refresh_token:string;expires_in:number}
    const res=NextResponse.redirect(base)
    res.cookies.set('joma_spotify_access',token.access_token,cookieOptions(token.expires_in))
    res.cookies.set('joma_spotify_refresh',token.refresh_token,cookieOptions(60*60*24*180))
    res.cookies.set('joma_spotify_exp',String(Date.now()+token.expires_in*1000),cookieOptions(token.expires_in))
    res.cookies.set('joma_spotify_state','',{...cookieOptions(0),maxAge:0})
    res.cookies.set('joma_spotify_verifier','',{...cookieOptions(0),maxAge:0})
    base.searchParams.set('spotify','connected')
    return NextResponse.redirect(base)
  }catch{
    base.searchParams.set('spotify','error');base.searchParams.set('reason','token_exchange')
    const res=NextResponse.redirect(base);clearSpotifyCookies(res);return res
  }
}
