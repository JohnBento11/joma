import {NextRequest,NextResponse} from 'next/server'
import {getSpotifyAccessToken,spotifyErrorMessage} from '@/lib/spotify-auth'
export const dynamic='force-dynamic'
export async function GET(req:NextRequest){
  const res=NextResponse.json({})
  const token=await getSpotifyAccessToken(req,res)
  if(!token)return NextResponse.json({error:'Spotify desconectado.'},{status:401})
  const url=new URL('https://api.spotify.com/v1/me/playlists')
  url.searchParams.set('limit','50')
  const r=await fetch(url,{headers:{Authorization:'Bearer '+token},cache:'no-store'})
  if(!r.ok)return NextResponse.json({error:spotifyErrorMessage(r.status)},{status:r.status})
  return NextResponse.json(await r.json(),{headers:{'Cache-Control':'no-store'}})
}
