import {NextResponse} from 'next/server'
import {clearSpotifyCookies} from '@/lib/spotify-auth'
export async function POST(){
  const res=NextResponse.json({ok:true});clearSpotifyCookies(res);return res
}
