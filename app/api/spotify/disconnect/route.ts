import {NextResponse} from 'next/server'
import {clearSpotifyCookies} from '@/lib/spotify-auth'
export async function POST(req:Request){
  const origin=req.headers.get('origin')
  if(origin&&origin!==new URL(req.url).origin)return NextResponse.json({error:'Origem inválida.'},{status:403})
  const res=NextResponse.json({ok:true});clearSpotifyCookies(res);return res
}
