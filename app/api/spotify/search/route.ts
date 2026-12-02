import {NextRequest,NextResponse} from 'next/server'
import {getSpotifyAccessToken,spotifyErrorMessage} from '@/lib/spotify-auth'
export const dynamic='force-dynamic'
export async function GET(req:NextRequest){
  const query=(req.nextUrl.searchParams.get('q')||'').trim()
  if(query.length<2)return NextResponse.json({error:'Digite pelo menos 2 caracteres.'},{status:400})
  if(query.length>100)return NextResponse.json({error:'A pesquisa é muito longa.'},{status:400})
  const base=NextResponse.json({})
  const token=await getSpotifyAccessToken(req,base)
  if(!token)return NextResponse.json({error:'Spotify desconectado.'},{status:401})
  const url=new URL('https://api.spotify.com/v1/search')
  url.searchParams.set('q',query);url.searchParams.set('type','track,artist,album,playlist');url.searchParams.set('limit','8')
  const response=await fetch(url,{headers:{Authorization:'Bearer '+token},cache:'no-store'})
  if(!response.ok)return NextResponse.json({error:spotifyErrorMessage(response.status)},{status:response.status})
  const data=await response.json()
  const out=NextResponse.json({
    tracks:data.tracks?.items||[],artists:data.artists?.items||[],
    albums:data.albums?.items||[],playlists:data.playlists?.items||[]
  },{headers:{'Cache-Control':'no-store'}})
  base.cookies.getAll().forEach(c=>out.cookies.set(c.name,c.value,c));return out
}
