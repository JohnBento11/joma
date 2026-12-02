import {NextRequest,NextResponse} from 'next/server'
import {getSpotifyAccessToken,spotifyErrorMessage} from '@/lib/spotify-auth'
export const dynamic='force-dynamic'
export async function PUT(req:NextRequest){
  const base=NextResponse.json({})
  const token=await getSpotifyAccessToken(req,base)
  if(!token)return NextResponse.json({error:'Spotify desconectado.'},{status:401})
  const body=await req.json().catch(()=>({}))
  const device=typeof body.device_id==='string'?body.device_id:''
  const uri=typeof body.playlist_uri==='string'?body.playlist_uri:''
  if(!device||!uri)return NextResponse.json({error:'Dispositivo ou playlist inválidos.'},{status:400})
  const transfer=await fetch('https://api.spotify.com/v1/me/player',{method:'PUT',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({device_ids:[device],play:true}),cache:'no-store'})
  if(!transfer.ok&&transfer.status!==204)return NextResponse.json({error:spotifyErrorMessage(transfer.status)},{status:transfer.status})
  const play=await fetch('https://api.spotify.com/v1/me/player/play?device_id='+encodeURIComponent(device),{method:'PUT',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({context_uri:uri}),cache:'no-store'})
  if(!play.ok&&play.status!==204)return NextResponse.json({error:spotifyErrorMessage(play.status)},{status:play.status})
  const out=NextResponse.json({ok:true});base.cookies.getAll().forEach(c=>out.cookies.set(c.name,c.value,c));return out
}
