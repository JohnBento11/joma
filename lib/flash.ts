import {redirect} from 'next/navigation'
import {headers} from 'next/headers'
async function here(fallback:string){
  try{const r=(await headers()).get('referer');if(r)return new URL(r)}catch{}
  return new URL(fallback,'http://x')
}
export async function fail(msg:string,fallback='/corp/chamados'):Promise<never>{
  const u=await here(fallback);u.searchParams.set('erro',msg);redirect(u.pathname+u.search)
}
export async function clearErro(fallback='/corp/chamados'):Promise<void>{
  const u=await here(fallback)
  if(u.searchParams.has('erro')){u.searchParams.delete('erro');redirect(u.pathname+u.search)}
}
