import {notFound} from 'next/navigation'
const FASE:Record<string,string>={chamados:'2',tarefas:'2',prazos:'2',relatorios:'2',equipe:'6',caderno:'3',materias:'3',livros:'3','post-its':'3',metas:'4',habitos:'4',projetos:'3',calendario:'4',focus:'4'}
export default async function Mod({params}:{params:Promise<{env:string;mod:string}>}){
  const {env,mod}=await params
  if((env!=='corp'&&env!=='pessoal')||!FASE[mod])notFound()
  return <div><h1 className="text-2xl font-semibold capitalize">{mod.replace('-',' ')}</h1><p className="mt-2 text-sm text-muted">Este módulo ainda não foi construído. Chega na Fase {FASE[mod]}.</p></div>
}
