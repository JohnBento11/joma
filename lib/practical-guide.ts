import type {TicketLike,Analysis,Finding} from '@/lib/intelligence'

export type PracticalGuide={title:string;steps:string[];interpretation:string[];handoff:string;matched:boolean;basis:string[]}
const clean=(s?:string|null)=>s?.trim()??''
const uniq=(items:string[])=>[...new Set(items.filter(Boolean))]
const latest=(t:TicketLike)=>[...(t.comments??[])].sort((a,b)=>b.created_at.localeCompare(a.created_at))[0]
const relevant=(f:Finding)=>f.level==='critical'||f.level==='warning'||f.level==='info'
/** Plans from the ticket's structured, explainable findings and chronological updates.
 * No classification from isolated keywords, and no claim of unrestricted semantic AI.
 * A future authorized LLM can interpret the narrative into validated typed facts.
 */
export function practicalGuide(t:TicketLike,a:Analysis):PracticalGuide{
 const findings=a.findings.filter(relevant)
 const last=latest(t)
 const context=uniq([
  clean(t.impact)&&'Impacto informado: '+clean(t.impact),
  clean(t.dependencies)&&'Dependência registrada: '+clean(t.dependencies),
  last?.body&&'Último comentário: '+last.body.trim().slice(0,180),
  a.needDate&&'Data necessária identificada: '+a.needDate,
  a.etaDate&&'Previsão identificada: '+a.etaDate,
  ...findings.slice(0,3).map(f=>'Achado: '+f.title)
 ].filter((x):x is string=>!!x))
 const steps:string[]=[]
 const interpretations:string[]=[]
 const add=(step:string)=>{if(!steps.includes(step))steps.push(step)}
 const top=findings[0]
 if(last?.body)add('Leia a última atualização do chamado e confirme com o responsável se ela ainda representa a situação atual. Não repita uma tentativa já registrada sem motivo.')
 if(t.status==='aguardando_terceiro'||t.status==='aguardando_usuario'){
  add('Identifique exatamente quem precisa responder e qual informação ou autorização está faltando.')
  add('Solicite esse retorno, combine quando verificar novamente e registre o contato no chamado.')
 }
 if(a.needDate&&a.etaDate&&a.etaDate>a.needDate){
  add('Confirme com o solicitante se a necessidade em '+a.needDate+' continua válida.')
  add('Confirme com o responsável a previsão de '+a.etaDate+' e pergunte se existe alternativa temporária autorizada.')
  interpretations.push('Se a previsão continuar posterior à necessidade, informe o risco ao responsável e combine uma alternativa ou novo prazo.')
 }
 if(a.needDate&&!a.etaDate&&findings.some(f=>/previsão|dependência|necessidade/i.test(f.title))){
  add('Pergunte ao responsável pela etapa pendente qual é a previsão real e registre a resposta.')
 }
 if(top?.action)add('Providência indicada pela análise: '+top.action)
 if(clean(t.next_action))add('Verifique a ação que já estava combinada no chamado: '+t.next_action!.trim()+'. Confirme se foi executada antes de criar outra.')
 if(a.triage?.relations?.length){
  add('Confira os chamados relacionados indicados pelo JOMA e compare horário, usuários e sintomas antes de assumir que são o mesmo problema.')
 }
 if(!steps.length||steps.length<3){
  add('Confirme com o solicitante qual atividade está impedida, desde quando e quem mais foi afetado. Anote a resposta.')
  add('Leia a descrição e os comentários em ordem cronológica. Separe o que já foi testado do que ainda falta verificar.')
  add('Escolha um teste seguro e autorizado para a hipótese mais provável, registre o resultado e só então decida o próximo passo.')
 }
 if(!interpretations.length)interpretations.push('Se o teste confirmar o problema, registre a evidência e encaminhe ao responsável pela etapa afetada. Se não confirmar, revise a hipótese antes de repetir procedimentos.')
 return {
  title:top?.title??'Entender o problema antes de agir',
  steps:steps.slice(0,6),
  interpretation:interpretations,
  handoff:'Descreva o sintoma real, quem foi afetado, o que já foi feito, resultados observados, horário e qual etapa depende de outra pessoa.',
  matched:!!top,
  basis:context
 }
}
