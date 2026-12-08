import {createServerClient,type CookieOptions} from '@supabase/ssr'
import {NextResponse,type NextRequest} from 'next/server'
type C={name:string;value:string;options:CookieOptions}
export async function middleware(req:NextRequest){
  let res=NextResponse.next({request:req})
  const sb=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{cookies:{getAll:()=>req.cookies.getAll(),setAll:(l:C[])=>{l.forEach(({name,value})=>req.cookies.set(name,value));res=NextResponse.next({request:req});l.forEach(({name,value,options})=>res.cookies.set(name,value,options))}}})
  // getSession le o cookie localmente (sem ir ao servidor do Supabase a cada clique).
  // Aqui ele so decide o redirecionamento; os dados continuam protegidos pelo RLS do banco.
  const {data:{session}}=await sb.auth.getSession()
  const user=session?.user
  const p=req.nextUrl.pathname
  if(!user&&p==='/corp')return NextResponse.redirect(new URL('/',req.url))
  if(!user&&p!=='/login'&&p!=='/')return NextResponse.redirect(new URL('/login',req.url))
  if(user&&p==='/login')return NextResponse.redirect(new URL('/corp',req.url))
  if(user&&(p==='/pessoal'||p.startsWith('/pessoal/')))return NextResponse.redirect(new URL('/corp',req.url))
  return res
}
export const config={matcher:['/((?!_next|favicon.ico|.*\\..*).*)']}
