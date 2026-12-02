import {NextRequest,NextResponse} from 'next/server'
import {getSpotifyAccessToken} from '@/lib/spotify-auth'
export const dynamic='force-dynamic'
export async function GET(req:NextRequest){
  const res=NextResponse.json({})
  try{
    const token=await getSpotifyAccessToken(req,res)
    const out=NextResponse.json({access_token:token},{headers:{'Cache-Control':'no-store, max-age=0'}})
    res.cookies.getAll().forEach(c=>out.cookies.set(c.name,c.value,c))
    return out
  }catch{return NextResponse.json({access_token:null},{status:401,headers:{'Cache-Control':'no-store'}})}
}
