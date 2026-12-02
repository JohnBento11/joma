import {createClient} from '@/lib/supabase/server'
export default async function Cfg(){
  const sb=await createClient();const {data:{user}}=await sb.auth.getUser()
  return <div><h1 className="text-2xl font-semibold">Configurações</h1><p className="mt-2 text-sm text-muted">Conectado como {user?.email}. Preferências e usuários chegam nas próximas fases.</p></div>
}
