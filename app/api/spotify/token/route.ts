import {NextRequest,NextResponse} from 'next/server'
import {getSpotifyAccessToken} from '@/lib/spotify-auth'
export const dynamic='force-dynamic'
export async function GET(req:NextRequest){
  const res=NextResponse.json({access_token:null})
  try{const token=await getSpotifyAccessToken(req,res);return NextResponse.json({access_token:token},{headers:{'Cache-Control':'no-store'}}).cookies?res:res}catch{return NextResponse.json({access_token:null},{status:401,headers:{'Cache-Control':'no-store'}})}
}
