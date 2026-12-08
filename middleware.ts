import {createServerClient,type CookieOptions} from '@supabase/ssr'
import {NextResponse,type NextRequest} from 'next/server'
type C={name:string;value:string;options:CookieOptions}
export async function middleware(req:NextRequest){
  if(req.nextUrl.pathname==='/demo')return NextResponse.next()
  let res=NextResponse.next({request:req})
  const sb=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{cookies:{getAll:()=>req.cookies.getAll(),setAll:(l:C[])=>{l.forEach(({name,value})=>req.cookies.set(name,value));res=NextResponse.next({request:req});l.forEach(({name,value,options})=>res.cookies.set(name,value,options))}}})
  const {data:{user}}=await sb.auth.getUser()
  const p=req.nextUrl.pathname
  if(!user&&p==='/corp')return NextResponse.redirect(new URL('/',req.url))
  if(!user&&p!=='/login'&&p!=='/'&&p!=='/demo')return NextResponse.redirect(new URL('/login',req.url))
  if(user&&p==='/login')return NextResponse.redirect(new URL('/corp',req.url))
  if(user&&(p==='/pessoal'||p.startsWith('/pessoal/')))return NextResponse.redirect(new URL('/corp',req.url))
  return res
}
export const config={matcher:['/((?!_next|favicon.ico|.*\\..*).*)']}
