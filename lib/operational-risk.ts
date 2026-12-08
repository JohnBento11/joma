// Triagem explicável: combina natureza do relato, efeito sobre o trabalho,
// atualizações e evidências cruzadas. Não envia textos a serviços externos.
import type {TicketLike} from './intelligence'
export type OperationalKind='blocking'|'batch'|'integration'|'contention'|'degradation'|'dependency'
export type Incident={kind:OperationalKind;severity:'critical'|'warning';evidence:string;summary:string;action:string;scope:boolean;attempted:boolean;reportedAt:string}
export type QueueTicket=TicketLike & {id:string;number:number;workspace_id?:string|null;department?:string|null;requester_name?:string|null}
export type Relation={id:string;number:number;type:'shared'|'duplicate';reason:string}
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const compact=(s:string)=>s.replace(/\s+/g,' ').trim().slice(0,230)
const closed=(s:string)=>['resolvido','cancelado'].includes(s)
const patterns={
  failure:/\b(?:falh\w*|erros?|trav\w*|rejeit\w*|interromp\w*|indispon\w*|fora do ar|nao (?:voltou a funcionar|liga|imprime|reconhece|passa|processa|carrega|envia|retorna|sincroniza|transmite|conclui|funciona|abre|acessa|responde|salva|avanca|termina|vai adiante|sai)|(?:fica|ficou) (?:pres[oa]|parad[oa]|carregando|rodando|girando)|(?:so|apenas) (?:processa|envia|gera|importa|exporta) (?:\d+|uma parte|alguns)|(?:o restante|os demais) (?:ficam|fica|ficaram) (?:pendentes?|parad[oa]s?)|estour\w*|timeout|tempo (?:limite|esgotado)|sem retorno|nao sai de|cai\w*|erro\s+\d{3})\b/,
  blocking:/\b(?:nao (?:consigo|consegui|consegu[iu]ram|conseguiu|consegue[m]?|conseguimos|podemos|pode[m]?|foi possivel|permite|da para|da pra|tem como|esta conseguindo)|sem (?:acesso|conexao|internet|sistema|permissao)|impossibilitad\w*|imped\w*|bloquead\w*|bloqueou|bloqueia|paralis\w*|(?:trabalho|operacao|atendimento|setor|equipe|rotina) (?:parad\w*|interromp\w*|sem funcionar)|(?:nao|nem) (?:liga|imprime|abre|entra|acessa|salva|finaliza|emite|gera|registra|executa|funciona|transmite|envia))\b/,
  batch:/\b(?:lotes?|massa|volume|processamento|fila de (?:envio|processamento)|remessa|importacao|exportacao|carga|registros em serie|varios (?:arquivos|registros|pedidos|documentos)|\d+ (?:arquivos|registros|notas|guias|pedidos|documentos))\b/,
  integration:/\b(?:integracao|sincroniz\w*|api|endpoint|webservice|web service|servico externo|terceir\w*|interface|interoperabilidade|transmissao|retorno do sistema|comunicacao entre|conector|dependencia externa)\b/,
  contention:/\b(?:concorr\w*|simultane\w*|disputa|recurso (?:ocupado|esgotado)|limite de (?:sessao|conexao|licenca|usuarios)|licencas? (?:ocupadas?|indisponiveis)|(?:um|outro) usuario (?:usa|entra|acessa)|quando (?:outra pessoa|outro usuario|todos|dois|mais de um)\b|lock|deadlock)\b/,
  degradation:/\b(?:lent[oa]s?|lentidao|demor\w* (?:muito|demais|para (?:carregar|responder|abrir))|(?:leva|levando) (?:\d+|muitos?) minutos|instabil\w*|oscil\w*|intermit\w*|congel\w*|travando|de vez em quando|cai e volta|quedas?|engasg\w*)\b/,
  scope:/\b(?:todos|varios|diversos|equipe inteira|setor inteiro|todo (?:o|a) (?:setor|equipe|departamento|unidade)|geral|coletiv\w*|em massa|mais de um|multipl\w*|ninguem|ningu[eé]m|em todas as maquinas|na unidade toda)\b/,
  dependency:/\b(?:aguard\w*|depend\w*|pendente|falta (?:a |o )?(?:liberacao|aprovacao|retorno|validacao)|sem retorno|terceir\w*)\b/,
  attempt:/\b(?:ja (?:tent\w*|reinici\w*|limp\w*|reinstal\w*|test\w*|troc\w*|valid\w*)|sem sucesso|nao adiantou|mesmo apos|continua igual|persist\w*)\b/,
  resolved:/\b(?:problema resolvido|normalizad[oa]s?|normalizou|voltou a funcionar|funcionando normalmente|acesso restabelecido|entregue ao colaborador|instalado e funcionando|restabelecid\w*|sem (?:falhas?|erros?|lentidao|instabilidade)|nao (?:houve|ha|tem) (?:falhas?|erros?|lentidao|bloqueio|instabilidade)|nao apresenta (?:falhas?|erros?|lentidao)|(?:ja )?(?:foi )?(?:corrigid[oa]|solucionad[oa]))\b/,
}
const clauses=(text:string)=>text.split(/(?:[.!?;\n]+|\s+(?:mas|porem|contudo|entretanto)\s+)/i).map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean)
const evidenceText=(t:TicketLike)=>[t.title,t.description,t.impact,t.dependencies,t.notes,t.attention].filter(Boolean).join('. ')
const situation=(raw:string)=>{
  const v=norm(raw).replace(/\b(?:sem (?:falhas?|erros?|lentidao|instabilidade)|nao (?:houve|ha|tem|apresenta) (?:falhas?|erros?|lentidao|bloqueio|instabilidade)|nao esta (?:lento|lenta|travando)|nao fica (?:pres[oa]|parad[oa]))\b/g,'')
  if(!v.trim())return null
  const p=patterns
  const failure=p.failure.test(v),blocking=p.blocking.test(v),degradation=p.degradation.test(v)
  // Demandas de implantação, mesmo urgentes, não são incidentes por si sós.
  if(/\b(?:evitar|prevenir|caso|se (?:houver|ocorrer|falhar)|risco de|para nao)\b/.test(v)&&!blocking&&!/\b(?:esta|continua|ocorreu|aconteceu|desde)\b/.test(v))return null
  if((p.batch.test(v)&&failure)||(p.batch.test(v)&&blocking))return 'batch' as const
  if(p.contention.test(v)&&(failure||blocking||degradation||/\b(?:ocupad\w*|esgotad\w*|limite|lock|deadlock)\b/.test(v)))return 'contention' as const
  if(p.integration.test(v)&&(failure||blocking))return 'integration' as const
  if(blocking)return 'blocking' as const
  if(degradation)return 'degradation' as const
  if(failure)return 'blocking' as const
  if(p.dependency.test(v)&&/\b(?:aguard\w*|depend\w*|pendente|sem retorno|falta)\b/.test(v))return 'dependency' as const
  return null
}
const priority:Record<OperationalKind,number>={batch:0,contention:1,integration:2,blocking:3,degradation:4,dependency:5}
const labels:Record<OperationalKind,string>={batch:'Falha em processamento ou lote',integration:'Possível gargalo de integração',contention:'Possível concorrência de recursos',blocking:'Possível impedimento operacional',degradation:'Possível degradação do serviço',dependency:'Etapa dependente de liberação ou retorno'}
export function inspectOperation(t:TicketLike):Incident|null{
  if(closed(t.status))return null
  const comments=[...(t.comments??[])].sort((a,b)=>b.created_at.localeCompare(a.created_at))
  const history=evidenceText(t)
  let selected:string[]=[]
  let reportedAt=t.opened_at
  let pendingDependency:{parts:string[];at:string}|null=null
  // Atualização recente explícita tem precedência sobre um sintoma histórico.
  // Comentário administrativo neutro não apaga uma falha anterior.
  for(const source of [...comments.map(c=>({text:c.body,at:c.created_at})),{text:history,at:t.opened_at}]){
    const parts=clauses(source.text)
    // Um relato de recuperação mais recente invalida sintomas antigos.
    const recovery=parts.findLastIndex(s=>patterns.resolved.test(norm(s))&&!/\b(?:nao|ainda nao|nao foi|nao ficou)\s+(?:foi )?(?:resolvid\w*|normaliz\w*|corrigid\w*|solucionad\w*|restabelecid\w*|voltou a funcionar|funcionando normalmente)\b/.test(norm(s)))
    const active=parts.slice(recovery+1).filter(s=>situation(s))
    if(recovery>=0&&!active.length){if(pendingDependency){selected=pendingDependency.parts;reportedAt=pendingDependency.at;break}return null}
    if(active.length){
      // A espera por retorno não apaga o bloqueio histórico ainda não normalizado.
      if(active.every(s=>situation(s)==='dependency')){pendingDependency??={parts:active,at:source.at};if(recovery>=0)break;continue}
      selected=active;reportedAt=source.at;break
    }
  }
  if(!selected.length&&pendingDependency){selected=pendingDependency.parts;reportedAt=pendingDependency.at}
  if(!selected.length)return null
  const context=norm([...selected, t.title, t.description, t.impact, t.dependencies].filter(Boolean).join('. '))
  const combined=selected.map(s=>({s,k:situation(s)!})).sort((a,b)=>priority[a.k]-priority[b.k]||Number(patterns.blocking.test(norm(b.s)))-Number(patterns.blocking.test(norm(a.s)))||b.s.length-a.s.length)
  let {s,k}=combined[0]
  // Um título contextualiza o sintoma mesmo quando a descrição o relata separadamente.
  if(k==='blocking'&&patterns.batch.test(context))k='batch'
  else if(k==='blocking'&&patterns.integration.test(context))k='integration'
  else if(k==='blocking'&&patterns.contention.test(context))k='contention'
  const scope=patterns.scope.test(norm([...selected,t.impact].filter(Boolean).join('. '))),blocked=patterns.blocking.test(norm(selected.join('. ')))
  const attempted=patterns.attempt.test(norm([history,...comments.map(c=>c.body)].join('. ')))
  const severity=k==='dependency'?'warning':blocked||scope||k==='batch'?'critical':'warning'
  const actions:Record<OperationalKind,string>={
    batch:'Identifique a etapa e o primeiro registro que falha; confira logs, fila e volume afetado antes de reprocessar para não duplicar registros.',
    integration:'Identifique o serviço de origem e destino; confira horário, logs e retorno da integração. Acione o responsável pela etapa que não responde.',
    contention:'Compare sessões simultâneas e uso do recurso; confira limites, bloqueios ou licenças antes de liberar ou alterar configurações.',
    blocking:'Reproduza a etapa impedida com o solicitante, registre mensagem e horário da falha e acione a equipe responsável pelo recurso afetado.',
    degradation:'Meça tempo de resposta no fluxo afetado e teste de outro ponto autorizado para separar problema local de degradação compartilhada.',
    dependency:'Identifique a etapa que falta, acione o responsável pela liberação ou retorno e combine o próximo ponto de acompanhamento.',
  }
  const symptom=norm(s).search(patterns.blocking)
  const failure=symptom<0?norm(s).search(patterns.failure):symptom
  const offset=failure<0?0:Math.max(0,failure-60)
  const excerpt=(offset>0?'…':'')+compact(s.slice(offset))
  const effect:Record<OperationalKind,string>={batch:'A continuidade do processamento pode estar comprometida.',integration:'O fluxo pode estar parado em uma comunicação entre serviços.',contention:'A disputa pelo recurso pode limitar a operação simultânea.',blocking:'Há sinal de impedimento na execução do trabalho.',degradation:'O serviço pode estar perdendo desempenho ou estabilidade.',dependency:'A continuidade depende de uma etapa ainda não liberada.'}
  return {kind:k,severity,scope,attempted,reportedAt,evidence:excerpt,summary:labels[k]+'. '+effect[k]+(scope?' O texto indica alcance possivelmente coletivo.':'')+' Relato: “'+excerpt+'”.',action:actions[k]+(attempted?' Considere os testes já relatados antes de repetir procedimentos.':'')}
}

const stop=new Set('para pelo pela com sem uma umas uns que dos das nao esta este isso esse essa foi ser tem muito chamado solicitacao suporte sistema sistemas acesso usuario usuarios colaborador problema falha erro lento lenta lentidao abertura preciso precisa consegue conseguir realizando realizado realizar funciona funcionando bloqueio bloqueado teste testar setor equipe hoje ontem amanha novamente ainda mesmo quando depois antes durante desde todos varios geral equipamento maquina computador notebook internet rede'.split(' '))
const tokens=(v:string)=>new Set(norm(v).match(/[a-z][a-z0-9_-]{2,}/g)?.filter(x=>!stop.has(x))??[])
const genericResource=new Set(['sistema','aplicativo','programa','portal','servico','rede','internet','notebook','computador','maquina','acesso','usuario','usuarios','outro','mesmo','empresa','setor','externo','interno','lento','lenta','fora','esta','nao','sem','com','para','de','do','da','dos','das','e','em','no','na','nos','nas','ao','aos','o','a','um','uma','novo','nova','falha','erro','travando','indisponivel','normal','geral','fica','ficou','apresenta','apresentou','continua','segue','funciona','parou','caiu','retorna','abre','carrega','processa','demora','recebe','envia','permite','gera','emite','travou','parado','parada','inoperante','instavel','problema','lentidao','trava','fora','acessado','utilizado','existente'])
function resources(t:QueueTicket){
  const text=norm([t.title,t.description,t.equipment,t.category,t.dependencies].filter(Boolean).join('. '))
  const set=new Set<string>()
  // Identificadores explícitos de recurso, não apenas categoria genérica.
  for(const m of text.matchAll(/\b(?:sistema|portal|aplicativo|software|servico|servidor|impressora|fila|integracao (?:com|do|da)|api|vpn|rede|modulo|site)\s+(?:de |do |da |no |na )?([a-z][a-z0-9_-]{2,})\b/g))if(!genericResource.has(m[1])&&!stop.has(m[1]))set.add(m[1])
  for(const m of text.matchAll(/\b(?:protheus|medicsys|medisys|glpi|totvs|outlook|sap|teams|sharepoint|oracle|sqlserver|office365|microsoft365|adfs|sistema[-_][a-z0-9]+)\b/g))set.add(m[0])
  for(const m of text.matchAll(/\b(?:srv|pc|nb|host|imp|sw)[-_][a-z0-9-]+\b/g)) set.add(m[0])
  return set
}
type Profile={t:QueueTicket;incident:Incident|null;resources:Set<string>;terms:Set<string>;dept:string;day:number}
const intersect=(a:Set<string>,b:Set<string>)=>[...a].filter(x=>b.has(x))
export function correlateQueue(tickets:QueueTicket[],incidents:Map<string,Incident|null>):Map<string,Relation[]>{
  const profiles=tickets.filter(t=>!closed(t.status)).map(t=>({t,incident:incidents.get(t.id)??null,resources:resources(t),terms:tokens([t.title,t.description].filter(Boolean).join(' ')),dept:norm(t.department??'').trim(),day:Math.floor(Date.parse(incidents.get(t.id)?.reportedAt??t.opened_at)/864e5)}))
  const result=new Map<string,Relation[]>()
  const index=new Map<string,Profile[]>()
  const keys=(p:Profile)=>p.t.workspace_id?[...p.resources,...(p.dept?['dept:'+p.dept]:[])].map(k=>p.t.workspace_id+'|'+k):[]
  for(const p of profiles)for(const key of keys(p)){const bucket=index.get(key)??[];bucket.push(p);index.set(key,bucket)}
  for(const p of profiles){
    if(!p.incident)continue
    const candidates=new Map<string,Profile>()
    for(const key of keys(p))for(const q of index.get(key)??[])if(q.t.id!==p.t.id&&q.incident&&Math.abs(p.day-q.day)<=3)candidates.set(q.t.id,q)
    const matches:{relation:Relation;score:number}[]=[]
    for(const q of candidates.values()){
      const sameDept=!!p.dept&&p.dept===q.dept,shared=intersect(p.resources,q.resources),common=intersect(p.terms,q.terms)
      const close=Math.abs(p.day-q.day)<=1,similar=common.length/Math.max(1,new Set([...p.terms,...q.terms]).size)
      const sameKind=p.incident.kind===q.incident!.kind
      const duplicate=sameKind&&(shared.length>0||sameDept)&&common.length>=2&&similar>=.5&&close
      // Sem recurso específico compartilhado, exige setor, proximidade e
      // sintomas complementares ou evidências textuais adicionais.
      const complementary=(p.incident.kind==='degradation')!==(q.incident!.kind==='degradation')
      const scopedDegradation=(p.incident.kind==='degradation'&&p.incident.scope)||(q.incident!.kind==='degradation'&&q.incident!.scope)
      const distinctResources=p.resources.size>0&&q.resources.size>0&&shared.length===0
      const sharedImpact=shared.length>0&&(sameDept||close)||sameDept&&close&&(!distinctResources&&(complementary&&(common.length>=1||scopedDegradation)||common.length>=2&&similar>=.25))
      if(!duplicate&&!sharedImpact)continue
      const reason=[shared.length?'recurso em comum: '+shared.slice(0,2).join(', '):'',sameDept?'mesmo departamento':'',close?'relatos em até um dia':'relatos em até três dias',duplicate?'sintomas e relatos semelhantes':complementary?'degradação e impedimento relatados':'sintomas potencialmente relacionados'].filter(Boolean).join('; ')
      matches.push({relation:{id:q.t.id,number:q.t.number,type:duplicate?'duplicate':'shared',reason},score:(duplicate?4:0)+shared.length*3+(sameDept?2:0)+(close?1:0)+similar})
    }
    if(matches.length)result.set(p.t.id,matches.sort((a,b)=>b.score-a.score||a.relation.number-b.relation.number).slice(0,3).map(m=>m.relation))
  }
  return result
}
