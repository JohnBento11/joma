export default function Erro({msg}:{msg?:string}){
  return msg?<p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">Não foi possível concluir: {msg}</p>:null
}
