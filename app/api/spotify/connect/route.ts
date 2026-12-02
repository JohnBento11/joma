import {NextRequest,NextResponse} from 'next/server'
import {challengeFor,cookieOptions,randomVerifier,SPOTIFY_SCOPES,spotifyConfig} from '@/lib/spotify-auth'
export const dynamic='force-dynamic'
export async function GET(req:NextRequest){
  try{
    const {clientId,redirectUri}=spotifyConfig()
    const state=randomVerifier().slice(0,32),verifier=randomVerifier()
    const url=new URL('https://accounts.spotify.com/authorize')
    url.searchParams.set('client_id',clientId);url.searchParams.set('response_type','code')
    url.searchParams.set('redirect_uri',redirectUri);url.searchParams.set('code_challenge_method','S256')
    url.searchParams.set('code_challenge',challengeFor(verifier));url.searchParams.set('state',state)
    url.searchParams.set('scope',SPOTIFY_SCOPES);url.searchParams.set('show_dialog','true')
    const res=NextResponse.redirect(url)
    res.cookies.set('joma_spotify_state',state,cookieOptions(600))
    res.cookies.set('joma_spotify_verifier',verifier,cookieOptions(600))
    return res
  }catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Falha ao iniciar Spotify.'},{status:500})}
}
