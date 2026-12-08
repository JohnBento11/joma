import PaineisExpansivos from '@/components/fx/PaineisExpansivos'
import MascaraReveal from '@/components/fx/MascaraReveal'
import RodapeJoma from '@/components/fx/RodapeJoma'
export const metadata={title:'Vitrine · JOMA'}
export default function Vitrine(){
  return <div className="mx-auto max-w-[1150px] space-y-16 p-6">
    <header><h1 className="text-3xl">Vitrine de animações</h1>
      <p className="mt-1 text-sm text-muted">Página de demonstração. Pode ser apagada sem afetar o resto do JOMA.</p></header>
    <section><h2 className="mb-3 text-lg">Painéis que expandem</h2>
      <PaineisExpansivos itens={[
        {titulo:'Chamados de TI',texto:'Prazos e status em cards'},
        {titulo:'Tarefas',texto:'O que fazer hoje'},
        {titulo:'Relatórios',texto:'Visão geral do trabalho'},
        {titulo:'StudySpace',texto:'Cadernos e post-its'}]}/></section>
    <section><h2 className="mb-3 text-lg">Máscara que revela (role a página)</h2>
      <MascaraReveal antes="Antes: tudo espalhado" depois="Depois: tudo no JOMA"/></section>
    <RodapeJoma colunas={[
      {titulo:'Navegação',links:[{rotulo:'Corporativo',href:'/corp'},{rotulo:'Configurações',href:'/configuracoes'}]}]}/>
  </div>
}
