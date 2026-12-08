import Shell from '@/components/shell'
import {createClient} from '@/lib/supabase/server'
import {redirect} from 'next/navigation'
export default async function L({children}:{children:React.ReactNode}){
 const sb=await createClient();const {data:{user}}=await sb.auth.getUser()
 if(!user)redirect('/login')
 const {data:member,error}=await sb.from('workspace_members').select('workspace_id').eq('user_id',user.id).limit(1).maybeSingle()
 if(error||!member)return <main className="mx-auto max-w-lg p-8"><h1 className="text-xl font-semibold">Acesso não autorizado</h1><p className="mt-2 text-sm">Solicite a inclusão no workspace ao responsável. Nenhum dado corporativo foi carregado.</p></main>
 return <Shell>{children}</Shell>
}
