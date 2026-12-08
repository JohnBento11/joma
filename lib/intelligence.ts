import {inspectOperation,correlateQueue,type Incident,type QueueTicket,type Relation} from './operational-risk'
import {CLOSED, type Ticket, daysTo, fmt, tz, addDays} from '@/lib/tickets'

/* ──────────────────────────────────────────────────────────────
   Inteligência do JOMA para chamados.
   Lê o texto do chamado e dos comentários (como uma pessoa leria),
   descobre a DATA EM QUE O COLABORADOR PRECISA e a PREVISÃO DE CHEGADA,
   confere o prazo de antecedência (7 dias) e escreve, com palavras
   claras, o que está errado, o que pode ser feito, ou se está tudo certo.
   ────────────────────────────────────────────────────────────── */

export const LEAD_DAYS_REQUIRED = 7

export type Level = 'critical' | 'warning' | 'info' | 'ok'
export type Finding = {level: Level; title: string; message: string; action?: string}
export type ContextFactor={label:string;detail:string;kind:'impact'|'dependency'|'workflow'|'technical'|'history'|'attention'|'timing'}
/** Formato antigo, mantido para compatibilidade com telas que já usam analyzeTicket. */
export type IntelligenceFinding = {level: 'critical' | 'warning'; title: string; message: string; action?: string}
export type Analysis = {
  level: 'critical' | 'warning' | 'ok'
  headline: string
  findings: Finding[]
  needDate: string | null
  etaDate: string | null
  leadDays: number | null
  needSource?: string
  etaSource?: string
  needTime?: string
  domain?: string
  evidence?: string
  leadPolicy?: boolean
  factors?: ContextFactor[]
  triage?: {classification:'Requer ação'|'Acompanhar'|'Prazo não confirmado'|'Sem alerta identificado';summary:string;correlation:string;alert:string;nextAction:string;relations:Relation[]}
}

type CommentLike = {body: string; created_at: string}
export type TicketLike = Pick<Ticket,
  'title' | 'description' | 'equipment' | 'category' | 'attention' | 'impact' | 'dependencies' |
  'next_action' | 'notes' | 'opened_at' | 'updated_at' | 'due_date' | 'scheduled_date' | 'status'
> & {comments?: CommentLike[];department?:string|null;assignee_id?:string|null;priority?:string;urgent?:boolean;needs_review?:boolean;events?:{kind:string;detail:string|null;created_at:string}[]}

const normalize = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const localDate = (iso: string) => new Date(iso).toLocaleDateString('en-CA', {timeZone: tz})
const MONTHS: Record<string, number> = {
  janeiro: 1, jan: 1, fevereiro: 2, fev: 2, marco: 3, mar: 3, abril: 4, abr: 4, maio: 5, mai: 5, junho: 6, jun: 6,
  julho: 7, jul: 7, agosto: 8, ago: 8, setembro: 9, set: 9, outubro: 10, out: 10, novembro: 11, nov: 11, dezembro: 12, dez: 12,
}
const MONTH_RE = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join('|')

function weekday(date: string) {
  const w = new Date(date + 'T12:00:00Z').toLocaleDateString('pt-BR', {weekday: 'long', timeZone: 'UTC'})
  return w.replace('-feira', '')
}
const dayLabel = (date: string) => `${weekday(date)} ${fmt(date)}`
const plural = (n: number, one: string, many: string) => `${n} ${Math.abs(n) === 1 ? one : many}`

function resolveDate(day: number, month: number | undefined, year: number | undefined, anchor: string): string | null {
  if (!Number.isInteger(day) || day < 1 || day > 31) return null
  if (month !== undefined && (month < 1 || month > 12)) return null
  const a = new Date(anchor + 'T12:00:00Z')
  let y = year ?? a.getUTCFullYear()
  let m = month !== undefined ? month - 1 : a.getUTCMonth()
  // "dia 3" escrito no dia 28 quer dizer o dia 3 do mês seguinte
  if (year === undefined && month === undefined && day < a.getUTCDate()) m += 1
  let d = new Date(Date.UTC(y, m, day, 12))
  if (d.getUTCDate() !== day || d.getUTCMonth() !== (m + 12) % 12) return null
  // "05/01" escrito em dezembro quer dizer janeiro do ano seguinte
  if (year === undefined && month !== undefined && d.getTime() < a.getTime() - 60 * 864e5) {
    y += 1
    d = new Date(Date.UTC(y, m, day, 12))
    if (d.getUTCDate() !== day || d.getUTCMonth() !== (m + 12) % 12) return null
  }
  return d.toISOString().slice(0, 10)
}

type Hit = {date: string; context: string; after: string; time?: string}

/** Encontra datas em um texto e guarda o trecho que vem antes de cada uma (para saber do que ela fala). */
function findDates(raw: string, anchor: string): Hit[] {
  const out: {index: number; end: number; date: string}[] = []
  let text = normalize(raw)
  const take = (re: RegExp, build: (m: RegExpMatchArray) => string | null) => {
    for (const m of text.matchAll(re)) {
      const date = build(m)
      if (date && m.index !== undefined) out.push({index: m.index, end: m.index + m[0].length, date})
    }
    // apaga o que já foi lido, para o mesmo trecho não ser lido duas vezes
    text = text.replace(re, s => ' '.repeat(s.length))
  }
  take(/(\d{4})-(\d{2})-(\d{2})/g, m => resolveDate(Number(m[3]), Number(m[2]), Number(m[1]), anchor))
  take(/(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{2,4}))?/g, m => {
    let y = m[3] ? Number(m[3]) : undefined
    if (y !== undefined && y < 100) y += 2000
    return resolveDate(Number(m[1]), Number(m[2]), y, anchor)
  })
  take(new RegExp(`(\\d{1,2})\\s+de\\s+(${MONTH_RE})(?:\\s+de\\s+(\\d{4}))?`, 'g'),
    m => resolveDate(Number(m[1]), MONTHS[m[2]], m[3] ? Number(m[3]) : undefined, anchor))
  take(/\bdia\s*(\d{1,2})(?![\d\/:h])/g, m => resolveDate(Number(m[1]), undefined, undefined, anchor))

  take(/\b(depois de amanha|amanha|hoje)\b/g, m => addDays(anchor, m[1] === 'hoje' ? 0 : m[1] === 'amanha' ? 1 : 2))
  take(/\b(?:na |nesta |proxima |ate |para )?(segunda|terca|quarta|quinta|sexta|sabado|domingo)(?:-feira)?\b/g, m => {
    const day = ['domingo','segunda','terca','quarta','quinta','sexta','sabado'].indexOf(m[1])
    const current = new Date(anchor+'T12:00:00Z').getUTCDay()
    const delta = (day-current+7)%7
    return addDays(anchor, delta || (m[0].includes('proxima') ? 7 : 0))
  })
  const source = normalize(raw)
  out.sort((a, b) => a.index - b.index)
  const hits: Hit[] = []
  let prevEnd = 0
  for (const o of out) {
    const start = Math.max(prevEnd, o.index - 180)
    // o trecho não atravessa pontuação forte
    const piece = source.slice(start, o.end).split(/[.;!?\n]/).pop() ?? ''
    const after = source.slice(o.end, Math.min(source.length, o.end+120, out[out.indexOf(o)+1]?.index ?? source.length)).split(/[.;!?\n]/)[0]
    const time = after.match(/^\s*(?:as|ate as|, as|a partir das)\s*(\d{1,2})(?:[:h](\d{2})|h)?\b/)
    hits.push({date: o.date, context: piece, after, time:time && +time[1]<24 && +(time[2]??0)<60 ? time[1].padStart(2,'0')+':'+(time[2]??'00') : undefined})
    prevEnd = o.end
  }
  return hits
}

const ARRIVAL = /\b(previsao(?: de entrega| de chegada)?|previst[oa]s?|cheg(?:a|ar|ara|ada|am)|liberacao prevista|previsao de liberacao|previsao de conclusao|conclusao prevista|entrega do fornecedor|prazo de entrega do fornecedor|estimativa|estimad[oa]s?|disponibilidade prevista|transportadora informou|fornecedor informou)\b/g
const NEED = /\b(entregar|entrega do|entrega de|entrega ao|entregue ao|precis[ao](?:m)?|necessari[oa]|necessidade|deve estar|devem estar|tem que|tem de|admissao|admitid[oa]|inicio|iniciar|inicia|iniciara|comeca|comecara|comecar|entra|ingressa|ingresso|contratacao|novo funcionario|nova funcionaria|pront[oa]s?|instalar|instalad[oa]|configurar|usar|utilizar|evento|reuniao|treinamento|inauguracao|fechamento|auditoria|transmissao|manutencao|corte|janela|bloqueio|limite|prazo limite|prazo final|envio|enviar|submeter|protocolar|homologacao|publicacao|reuniao|vencimento|expira|expiracao|vencera|renovar|validade|processamento|inicio da rotina)\b/g
type Role = 'need' | 'arrival' | 'unknown'
function roleOf(hit: Hit): Role {
  const {context,after} = hit
  // A palavra mais próxima da data é mais relevante que o assunto da frase inteira.
  // Ex.: "fornecedor avisou que o colaborador começa dia 16".
  const clause = context.replace(/\b(colaborador[ae]?|funcionario[ae]?)\b/g, ' ')
  const a = [...clause.matchAll(ARRIVAL)].at(-1)
  const n = [...clause.matchAll(NEED)].at(-1)
  if (/\b(sem previsao|previsao cancelada|nao ha previsao|nao tem previsao)\b/.test(clause)) return 'unknown'
  if (/\b(?:ja (?:tentamos|realizamos|enviamos|ocorreu)|tentativa anterior|ocorreu|foi (?:feito|enviado|aberto|solicitado)|desde|no dia anterior)\b/.test(clause) && !/\b(?:precisa|necessita|ate|prazo|previst[oa]|previsao)\b/.test(clause)) return 'unknown'
  if (/\b(?:corte|fecha|fechamento|encerra|encerramento|bloqueia|bloqueio|janela|limite|expira|vencimento)\b/.test(clause) && !a) return 'need'
  if (a && (!n || (a.index ?? 0) > (n.index ?? 0))) return 'arrival'
  if (n) return 'need'
  if (/\b(?:para|ate|pro) (?:o )?dia\b/.test(context)) return 'need'
  if (/\b(colaborador[ae]?|funcionario[ae]?)\b/.test(context) && /\b(inicia|comeca|entra|ingressa|precisa)\b/.test(after)) return 'need'
  if (/^\s*(?:e |sera |esta )?(?:a |o )?(?:admissao|inicio|inauguracao|treinamento|fechamento|auditoria|reuniao|corte|janela|transmissao|manutencao|vencimento|limite)\b/.test(after)) return 'need'
  return 'unknown'
}

const EQUIPMENT_RE = /\b(notebook|laptop|computador|desktop|pc|maquina|monitor|tela|celular|smartphone|tablet|impressora|headset|fone|mouse|teclado|nobreak|equipamento|dock|webcam)\b/

type Domain = 'hardware'|'device'|'access'|'certificate'|'network'|'system'|'operation'
function classify(t: TicketLike): Domain {
  const primary=normalize([t.title,t.category].filter(Boolean).join(' '))
  const body=normalize([t.description,t.equipment,t.dependencies].filter(Boolean).join(' '))
  const detect=(v:string):Domain|null=>{
    if (/\b(certificado|certificad[oa]s?|ssl|tls|token digital|assinatura digital)\b/.test(v)) return 'certificate'
    if (/\b(rede|vpn|wifi|wi-fi|dns|dhcp|firewall|conectividade|internet|switch)\b/.test(v)) return 'network'
    if (/\b(acesso|permissao|permissoes|senha|credencial|login|perfil|autenticacao|usuario)\b/.test(v)) return 'access'
    if (EQUIPMENT_RE.test(v) && /\b(compra|aquisicao|entrega|fornecimento|admissao|estoque|emprestimo|substituicao|novo|nova|solicitacao de)\b/.test(v) && !/\b(reparo|conserto|defeito|manutencao|falha|erro|formata[rc]|formatacao)\b/.test(v)) return 'hardware'
    if (EQUIPMENT_RE.test(v) && /\b(reparo|conserto|defeito|manutencao|falha|erro|nao liga|nao carrega|travando|quebrad[oa]|tela preta|formata[rc]|formatacao)\b/.test(v)) return 'device'
    if (/\b(sistema|software|protheus|medicsys|aplicativo|integracao|configuracao|configurar|erro|instalacao|instalar|atualizacao|atualizar|formata[rc]|formatacao|reparo|conserto|manutencao)\b/.test(v)) return 'system'
    return null
  }
  return detect(primary) ?? detect(body) ?? 'operation'
}
const DOMAIN_LABEL:Record<Domain,string>={hardware:'Entrega física',device:'Equipamentos e manutenção',access:'Acessos e permissões',certificate:'Certificados',network:'Rede e conectividade',system:'Sistemas e configurações',operation:'Rotina operacional'}
function nextStep(domain:Domain, situation:'conflict'|'dependency'|'near'|'past'='conflict') {
  const base:Record<Domain,string>={
    hardware:'Confirme a disponibilidade e a data de entrega. Se não for possível antecipar, avalie um equipamento reserva autorizado.',
    device:'Identifique o equipamento e reproduza o defeito; confirme a condição de uso e acione o suporte responsável pelo reparo.',
    access:'Valide a aprovação e acione a equipe de acessos; teste a permissão com o solicitante. Use apenas alternativas autorizadas, sem compartilhar credenciais.',
    certificate:'Confirme validade e requisitos de renovação com o responsável; valide o certificado antes do corte e planeje a reversão.',
    network:'Acione a infraestrutura, valide as dependências e teste a conectividade antes da janela; combine contingência autorizada.',
    system:'Acione a equipe do sistema, reproduza o problema e valide a correção ou configuração antes da janela.',
    operation:'Confirme a etapa que precisa ocorrer antes do compromisso, alinhe o responsável e valide uma alternativa com o solicitante.',
  }
  return (situation==='past'?'Confirme primeiro se a necessidade já foi atendida. ':situation==='dependency'?'Confirme quem deve liberar a etapa e registre uma previsão. ':'')+base[domain]
}

const RISK_WORDS = ['atrasad', 'nao chegou', 'sem previsao', 'indisponivel', 'cancelad', 'nao sera possivel', 'urgente', 'bloquead', 'impedid', 'sem equipamento', 'nao conseguimos', 'nao ha estoque', 'sem estoque', 'faltando']

const nearWindow=(date:string|null,today:string)=>!!date&&daysTo(date,today)>=0&&daysTo(date,today)<=1
const SEVERITY: Record<Level, number> = {critical: 0, warning: 1, info: 2, ok: 3}

export function analyzeTicketFull(t: TicketLike, today: string, incident:Incident|null=inspectOperation(t), relations?:Relation[]): Analysis {
  const empty: Analysis = {level: 'ok', headline: 'Chamado encerrado.', findings: [], needDate: null, etaDate: null, leadDays: null}
  if (CLOSED.includes(t.status)) return empty

  const opened = localDate(t.opened_at)
  const fieldsText = [t.title, t.description, t.impact, t.dependencies, t.notes, t.attention, t.next_action].filter(Boolean).join('. ')
  const comments = [...(t.comments ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at)) // mais novo primeiro

  // Comentários são lidos em ordem cronológica inversa. Uma atualização
  // explícita prevalece; ausência de data não apaga uma necessidade antiga.
  let needDate: string | null = t.scheduled_date ?? null
  let needSource = needDate ? 'Data necessária registrada' : undefined
  let needTime:string|undefined
  let evidence:string|undefined
  let revised=false
  let etaDate: string | null = null
  let etaSource: string | undefined
  const sources = [
    ...comments.map(c => ({text:c.body, anchor:localDate(c.created_at), label:'Comentário de '+fmt(localDate(c.created_at))})),
    {text:t.description??'', anchor:opened, label:'Descrição do chamado'},
    {text:[t.title,t.impact,t.dependencies,t.notes,t.attention,t.next_action].filter(Boolean).join('. '), anchor:opened, label:'Outros dados do chamado'},
  ]
  let etaUnknown = false
  const lastText = normalize(comments[0]?.body ?? '')
  const confirmedDelivery = /\b(?:ja |foi )?(?:entregue ao|entregue para|entregue e|atendido|atendida|liberado para|liberado ao|instalado e funcionando|configurado e entregue)\b/.test(lastText) && !/\b(?:nao|ainda|sera|deve|precisa|aguardando|previsao|previsto)\b/.test(lastText)
  for (const source of sources) {
    const hits = findDates(source.text,source.anchor)
    const needs = hits.filter(x => roleOf(x) === 'need').map(hit=>{const offset=hit.context.match(/\b(\d{1,2})\s+dias?\s+(?:corridos?\s+)?antes\s+(?:d[ao]\s+)?/);return offset?{...hit,date:addDays(hit.date,-Number(offset[1]))}:hit}).sort((a,b)=>a.date.localeCompare(b.date)||(a.time??'23:59').localeCompare(b.time??'23:59'))
    if (needs.length && !revised) {
      const candidate=needs[0]
      const revision=source.label.startsWith('Comentário') && /\b(?:nova data (?:necessaria|de necessidade)|necessidade (?:alterada|reagendada)|reagendad[oa] para|compromisso (?:adiado|remarcado))\b/.test(normalize(source.text))
      if(revision || !needDate || candidate.date<needDate || (candidate.date===needDate&&candidate.time&&(!needTime||candidate.time<needTime))){
        needDate=candidate.date;needTime=candidate.time;needSource=source.label
        evidence=(candidate.context+' '+candidate.after).trim().slice(0,220)
        if(revision) revised=true
      }
    }
    if (!etaDate && !etaUnknown) {
      const arrivals = hits.filter(x=>roleOf(x)==='arrival')
      if (/\b(sem previsao|previsao cancelada|nao ha previsao|nao tem previsao|previsao indefinida)\b/.test(normalize(source.text)) && !arrivals.length) {
        etaUnknown = true
      } else if (arrivals.length) {
        etaDate = arrivals.at(-1)!.date
        etaSource = source.label
      }
    }
  }

  const findings: Finding[] = []
  const domain=classify(t)
  const physical=domain==='hardware'
  const action=(situation:'conflict'|'dependency'|'near'|'past'='conflict')=>nextStep(domain,situation)
  const leadDays = needDate ? daysTo(needDate, opened) : null
  const toNeed = needDate ? daysTo(needDate, today) : null
  const staleDays = daysTo(today, localDate(comments[0]?.created_at && comments[0].created_at > t.updated_at ? comments[0].created_at : t.updated_at))

  // A) A data em que o colaborador precisa já passou
  if (!confirmedDelivery && needDate && toNeed !== null && toNeed < 0) {
    findings.push({
      level: 'critical',
      title: 'A necessidade operacional já passou',
      message: `A necessidade indicada era ${dayLabel(needDate)} (há ${plural(-toNeed, 'dia', 'dias')}) e o chamado continua aberto.`,
      action: 'Confirme com o colaborador se já foi atendido. Se sim, atualize e feche o chamado. Se não, avise o gestor e combine um novo prazo hoje.',
    })
  }

  // B) Previsão de chegada x data necessária
  if (!confirmedDelivery && needDate && etaDate) {
    const gap = daysTo(etaDate, needDate)
    if (gap > 0) {
      findings.push({
        level: 'critical',
        title: 'Previsão posterior à necessidade real',
        message: `A necessidade indicada é ${dayLabel(needDate)}, mas a previsão de atendimento é ${dayLabel(etaDate)}. Há risco de ficar ${plural(gap, 'dia', 'dias')} sem atendimento.`,
        action: action(),
      })
    } else if (gap === 0 || gap === -1) {
      findings.push({
        level: 'warning',
        title: 'Margem muito curta até a necessidade',
        message: `O atendimento está previsto para ${dayLabel(etaDate)} e a necessidade é em ${dayLabel(needDate)}. Qualquer atraso estoura o prazo.`,
        action: action('near'),
      })
    } else {
      findings.push({
        level: 'ok',
        title: 'Previsão dentro do prazo',
        message: `O atendimento está previsto para ${fmt(etaDate)}, ${plural(-gap, 'dia', 'dias')} antes de a necessidade indicada (${fmt(needDate)}).`,
      })
    }
  }

  // C) A previsão de atendimento já passou
  if (!confirmedDelivery && etaDate && daysTo(etaDate, today) < 0 && !(needDate && daysTo(etaDate, needDate) > 0)) {
    findings.push({
      level: 'warning',
      title: 'A previsão de atendimento já passou',
      message: `A previsão era ${fmt(etaDate)} e o chamado continua aberto.`,
      action: action('past'),
    })
  }

  // D) Foi aberto com menos de 7 dias de antecedência
  if (!confirmedDelivery && needDate && leadDays !== null && toNeed !== null && toNeed >= 0) {
    if (leadDays < 0) {
      findings.push({
        level: 'critical',
        title: 'A data necessária é anterior à abertura do chamado',
        message: `O chamado foi aberto em ${dayLabel(opened)}, depois da data em que o colaborador precisa (${dayLabel(needDate)}).`,
        action: 'Confirme a data real com o solicitante e corrija o campo "Data necessária".',
      })
    } else if (physical && leadDays < LEAD_DAYS_REQUIRED) {
      findings.push({
        level: leadDays <= 3 ? 'critical' : 'warning',
        title: `Aberto com pouca antecedência (${plural(leadDays, 'dia', 'dias')}, o combinado é ${LEAD_DAYS_REQUIRED})`,
        message: `O chamado foi aberto em ${dayLabel(opened)} para ${dayLabel(needDate)}. A antecedência está abaixo dos ${LEAD_DAYS_REQUIRED} dias adotados para entregas físicas.`,
        action: action(),
      })
    }
  }

  // E) Depende de terceiro, tem data necessária e ninguém registrou previsão
  const waitingThird = t.status === 'aguardando_terceiro' || /\b(aguardando|depende|dependemos|aprovacao|liberacao|validacao|precisa autorizar|fornecedor|terceiro|retorno|pendente)\b/.test(normalize([t.description,t.dependencies,t.attention,lastText].filter(Boolean).join(' ')))
  if (!confirmedDelivery && needDate && !etaDate && (waitingThird || etaUnknown) && toNeed !== null && toNeed >= 0 && toNeed <= 10) {
    findings.push({
      level: 'warning',
      title: 'Dependência sem previsão definida',
      message: `A necessidade indicada é ${dayLabel(needDate)} (faltam ${plural(toNeed, 'dia', 'dias')}), e eu não encontrei nenhuma previsão de atendimento no chamado.`,
      action: action('dependency'),
    })
  }

  // F) A data está perto e o chamado nem começou
  if (!confirmedDelivery && needDate && toNeed !== null && toNeed >= 0 && toNeed <= 3 && (t.status === 'novo' || t.status === 'pendente')) {
    findings.push({
      level: 'critical',
      title: 'A data está chegando e o chamado ainda não começou',
      message: `Faltam ${plural(toNeed, 'dia', 'dias')} para ${dayLabel(needDate)} e o status ainda é "${t.status === 'novo' ? 'novo' : 'pendente'}".`,
      action: action('near'),
    })
  }

  // G) Prazo do chamado vencido ou depois da data necessária
  if (!confirmedDelivery && t.due_date && t.due_date < today) {
    findings.push({
      level: 'critical',
      title: 'Prazo do chamado vencido',
      message: `O prazo registrado venceu em ${fmt(t.due_date)} e o chamado continua aberto.`,
      action: 'Verifique a etapa pendente, confirme o impacto com o responsável e registre uma previsão realista. Não altere o prazo apenas para retirar o alerta.',
    })
  } else if (!confirmedDelivery && needDate && t.due_date && t.due_date > needDate) {
    findings.push({
      level: 'critical',
      title: 'Prazo de atendimento posterior à necessidade real',
      message: `O prazo do chamado é ${fmt(t.due_date)}, mas a necessidade é em ${fmt(needDate)}. O prazo registrado não representa a necessidade real.`,
      action: action(),
    })
  }

  // Janelas com horário exigem atuação anterior, mesmo quando a data formal coincide.
  if (!confirmedDelivery && needDate && needTime && t.due_date && t.due_date>=needDate) findings.push({
    level:toNeed!==null&&toNeed<=1?'critical':'warning',title:'Janela operacional com horário limite',
    message:`O texto indica uma janela em ${fmt(needDate)} às ${needTime}. Um prazo registrado somente por dia não garante atendimento antes do corte.`,action:action('near')})
  const impactText=normalize([t.description,t.impact,lastText].filter(Boolean).join(' '))
  const blocked=!!incident&&incident.kind!=='dependency'
  const undatedWindow=!needDate&&/\b(corte|janela|fechamento|encerramento|transmissao|auditoria|manutencao programada|prazo limite|envio previo)\b/.test(impactText)
  if(!confirmedDelivery&&undatedWindow&&!blocked)findings.push({level:'warning',title:'Janela operacional sem data confirmada',message:'A descrição menciona um compromisso ou corte operacional, mas não identifiquei com segurança o dia limite.',action:'Confirme com o solicitante a data e o horário de corte, registre a necessidade real e alinhe a execução. '+action('near')})
  let operational:Finding|undefined
  if(!confirmedDelivery&&incident){
    const related=!!relations?.length
    const targeted:Partial<Record<Domain,string>>={access:'Valide o perfil, a permissão e o retorno da autenticação; não compartilhe credenciais.',certificate:'Confira validade, cadeia de confiança e erro de assinatura no serviço afetado.',network:'Compare conectividade de outro ponto autorizado e confira caminho, DNS e alcance da falha.',device:'Isole o equipamento afetado e compare alimentação, periféricos ou diagnóstico compatível com o defeito.',system:'Identifique módulo, operação e mensagem de erro; confira os registros desse fluxo.',hardware:'Confirme disponibilidade e a etapa da entrega física.'}
    operational={level:incident.severity==='critical'||(related&&incident.kind!=='dependency')?'critical':'warning',title:incident.kind==='dependency'?'Dependência operacional':incident.kind==='degradation'?'Degradação do serviço relatada':incident.kind==='batch'?'Falha em processamento ou lote':incident.kind==='integration'?'Possível gargalo de integração':incident.kind==='contention'?'Possível concorrência de recursos':'Impedimento operacional relatado',message:incident.summary,action:incident.action+((incident.kind==='blocking'||incident.kind==='dependency')&&targeted[domain]?' '+targeted[domain]:'')+(related?' Compare horário e sintomas com os chamados relacionados antes de tratar como ocorrências isoladas.':'')}
    findings.push(operational)
  }
  if (!confirmedDelivery && nearWindow(needDate,today) && !etaDate && !waitingThird && !blocked && !['novo','pendente'].includes(t.status)) findings.push({level:'warning',title:'Necessidade próxima sem confirmação de atendimento',message:`A necessidade indicada é ${fmt(needDate)}; não há uma previsão confirmada no texto.`,action:action('near')})
  if (confirmedDelivery) findings.push({level:'warning', title:'Atualização indica possível atendimento concluído', message:'O último comentário indica que a entrega ou atendimento já aconteceu, mas o chamado continua aberto.', action:'Confirme com o solicitante se o atendimento foi completo e, se estiver tudo certo, encerre o chamado.'})

  // H) Movimento e responsabilidade têm peso próprio, não só perto de uma data.
  const nearNeed = toNeed !== null && toNeed >= 0 && toNeed <= 7
  if (!confirmedDelivery && ((staleDays >= 3) || (nearNeed && staleDays >= 2))) {
    const holding=t.status==='aguardando_terceiro'||t.status==='aguardando_usuario'
    const first=t.status==='novo'||t.status==='pendente'
    findings.push({
      level: 'warning',
      title: first?'Chamado ainda sem triagem':holding?'Retorno sem atualização':`Sem atualização há ${plural(staleDays, 'dia', 'dias')}`,
      message: `Há ${plural(staleDays,'dia','dias')} sem movimentação registrada.`+(first?' O chamado permanece na fila inicial.':holding?' A continuidade depende de retorno.':' O andamento precisa ser verificado.'),
      action: first?'Faça a triagem, valide o impacto e defina responsável e próxima providência.':holding?'Acione quem deve retornar, registre o ponto pendente e combine a retomada.':'Confira o que já foi executado e registre o próximo passo e seu responsável.',
    })
  }
  if(!confirmedDelivery&&!incident&&(t.status==='aguardando_terceiro'||t.status==='aguardando_usuario')){
    findings.push({level:'warning',title:'Dependência de retorno',message:t.status==='aguardando_terceiro'?'O status indica espera por terceiro. A execução pode depender de uma liberação externa.':'O status indica espera por informação ou validação do solicitante.',action:t.status==='aguardando_terceiro'?'Confirme qual etapa depende do terceiro e cobre o retorno com o responsável indicado.':'Solicite a informação ou validação que falta e registre o retorno necessário.'})
  }
  if(!confirmedDelivery&&t.assignee_id===null&&(t.status==='novo'||t.status==='pendente'))findings.push({level:'warning',title:'Chamado sem responsável',message:'O chamado está na fila inicial e não tem responsável atribuído.',action:'Defina um responsável pela triagem e registre a primeira providência.'})
  if(!confirmedDelivery&&(t.urgent||t.priority==='critica'||t.needs_review)&&!findings.some(f=>f.level==='critical'||f.level==='warning')){
    findings.push({level:'warning',title:'Sinalização operacional registrada',message:t.urgent?'O chamado foi sinalizado como urgente. A extensão do impacto ainda deve ser validada.':t.needs_review?'O chamado está marcado para revisão.':'A prioridade registrada é crítica, mas não há impedimento confirmado no relato.',action:'Valide o impacto com o responsável e defina a prioridade real da providência.'})
  }

  // I) O último comentário fala de problema
  const last = comments[0]
  {
    const body = normalize(last?.body || fieldsText).replace(/\b(?:sem atraso|nao (?:esta|esta mais|houve) atrasad[oa]|problema resolvido|desbloqueado)\b/g,'')
    if (!confirmedDelivery && !incident && RISK_WORDS.filter(w=>['atrasad','nao chegou','sem previsao','cancelad','nao sera possivel','nao ha estoque','sem estoque'].includes(w)).some(w => body.includes(w))) {
      findings.push({
        level: 'warning',
        title: 'O texto indica um possível impedimento',
        message: last ? 'A última atualização indica que algo pode estar travando o atendimento.' : 'A descrição ou observações indicam que algo pode estar travando o atendimento.',
        action: action('dependency'),
      })
    }
  }

  // J) Não achei a data necessária em um chamado de equipamento
  const requiresWindow=physical||undatedWindow||/\b(?:prazo|data limite|ate o dia|para o dia|necessidade em|precisa em|precisa dia|vencimento)\b/.test(normalize(t.description??''))
  if (!needDate && !incident && !confirmedDelivery && requiresWindow && !findings.some(f=>f.level==='critical'||f.level==='warning')) {
    findings.push({
      level: 'info',
      title: 'Necessidade sem data confirmada',
      message: 'Não identifiquei uma data de necessidade com segurança no texto. Isso não significa que não exista um prazo operacional.',
      action: 'Confirme com o solicitante se existe uma data ou janela de necessidade. Registre-a se houver.',
    })
  }

  findings.sort((a, b) => Number(b===operational&&blocked)-Number(a===operational&&blocked) || SEVERITY[a.level] - SEVERITY[b.level] || Number(b.title === 'Previsão posterior à necessidade real') - Number(a.title === 'Previsão posterior à necessidade real'))
  const hasCritical = findings.some(f => f.level === 'critical')
  const hasWarning = findings.some(f => f.level === 'warning')
  const level: Analysis['level'] = hasCritical ? 'critical' : hasWarning ? 'warning' : 'ok'

  let headline: string
  if (operational&&findings[0]===operational) headline=operational.title
  else if (hasCritical) headline = findings.find(f => f.level === 'critical')!.title
  else if (hasWarning) headline = findings.find(f => f.level === 'warning')!.title
  else if (needDate && etaDate) headline = `Previsão compatível: atendimento em ${fmt(etaDate)} e a necessidade é em ${fmt(needDate)}.`
  else if (needDate && toNeed !== null) headline = `Sem conflito de datas identificado: a necessidade é ${fmt(needDate)} (${toNeed === 0 ? 'hoje' : plural(toNeed, 'dia', 'dias')}).`
  else headline = requiresWindow?'Sem alerta identificado; data de necessidade não confirmada.':'Sem alerta operacional identificado no contexto disponível.'

  const primary=findings[0]
  const effectiveRelations=confirmedDelivery?[]:relations??[]
  const firstRelation=effectiveRelations[0]
  const correlation=firstRelation?`#${firstRelation.number}: ${firstRelation.type==='duplicate'?'Possível duplicidade':'Possível impacto compartilhado / sintoma colateral'} (${firstRelation.reason}).${effectiveRelations.length>1?' Mais '+(effectiveRelations.length-1)+' possível(is) relação(ões).':''}`:relations===undefined?'Fila não consultada nesta prévia.':'Sem correlação consistente nos chamados abertos analisados.'
  const classification=level==='critical'?'Requer ação':level==='warning'?'Acompanhar':!needDate&&requiresWindow?'Prazo não confirmado':'Sem alerta identificado'
  const secondary=findings.find(f=>f!==primary&&f.level==='critical')
  const factors:ContextFactor[]=[]
  const clip=(v:string,length=180)=>v.replace(/\s+/g,' ').trim().slice(0,length)
  if(t.impact?.trim())factors.push({kind:'impact',label:'Impacto informado',detail:clip(t.impact)})
  else if(incident?.scope)factors.push({kind:'impact',label:'Alcance',detail:'O relato pode afetar mais de um usuário ou fluxo; confirme a extensão.'})
  if(t.dependencies?.trim())factors.push({kind:'dependency',label:'Dependência registrada',detail:clip(t.dependencies)})
  else if(comments[0]&&/\b(?:aguardando|dependemos|depende de|sem retorno|falta liberacao)\b/.test(normalize(comments[0].body)))factors.push({kind:'dependency',label:'Dependência informada na atualização',detail:clip(comments[0].body)})
  else if(t.status==='aguardando_terceiro'||t.status==='aguardando_usuario')factors.push({kind:'dependency',label:'Dependência indicada pelo status',detail:t.status==='aguardando_terceiro'?'Aguardando terceiro; identificar o retorno necessário.':'Aguardando usuário; identificar informação ou validação necessária.'})
  if(t.status==='novo'||t.status==='pendente')factors.push({kind:'workflow',label:'Movimentação',detail:`Status ${t.status==='novo'?'Novo':'Pendente'}`+(staleDays>=1?` há pelo menos ${plural(staleDays,'dia','dias')} sem atualização.`:'.')})
  else if(staleDays>=3)factors.push({kind:'workflow',label:'Movimentação',detail:`Sem atualização há ${plural(staleDays,'dia','dias')}.`})
  if(t.assignee_id===null)factors.push({kind:'workflow',label:'Responsabilidade',detail:'Nenhum responsável atribuído.'})
  if(t.next_action?.trim())factors.push({kind:'workflow',label:'Próxima ação cadastrada',detail:clip(t.next_action)})
  if(t.attention?.trim())factors.push({kind:'attention',label:'Atenção especial',detail:clip(t.attention)})
  if(t.category||t.department||t.equipment)factors.push({kind:'technical',label:'Contexto do recurso',detail:[t.category,t.department,t.equipment].filter(Boolean).join(' · ')})
  if(comments[0])factors.push({kind:'history',label:'Última atualização',detail:`${fmt(localDate(comments[0].created_at))} · ${clip(comments[0].body)}`})
  const movement=[...(t.events??[])].sort((a,b)=>b.created_at.localeCompare(a.created_at)).find(e=>['status','responsável','próxima ação'].includes(e.kind))
  if(movement)factors.push({kind:'history',label:'Última movimentação registrada',detail:`${fmt(localDate(movement.created_at))} · ${movement.kind}${movement.detail?' · '+clip(movement.detail):''}`})
  if(needDate||etaDate||t.due_date)factors.push({kind:'timing',label:'Janela de execução',detail:[needDate?'Necessidade: '+fmt(needDate)+(needTime?' às '+needTime:''):'',t.due_date?'Prazo registrado: '+fmt(t.due_date):'',etaDate?'Previsão: '+fmt(etaDate):''].filter(Boolean).join(' · ')})
  // O diagnóstico combina o achado principal com a natureza, o impacto e a
  // dependência informada. A janela só entra como alerta quando material.
  const context=factors.filter(f=>f.kind==='impact'||f.kind==='dependency').slice(0,2).map(f=>f.label+': '+f.detail+'.').join(' ')
  const situationSummary=(operational&&primary===operational?'':'Natureza: '+DOMAIN_LABEL[domain]+'. ')+(primary?.message??headline)
  const riskAlert=[secondary?.title,operational&&primary===operational?(effectiveRelations.length?'Relação ainda não confirmada; não presuma causa comum.':'Não presuma causa raiz sem verificar o alcance.'):undefined,t.assignee_id===null?'Sem responsável atribuído.':undefined].filter(Boolean).join(' ')
  const triage:NonNullable<Analysis['triage']>={classification,summary:situationSummary+(context?' '+context:''),correlation,alert:riskAlert||(primary?.level==='critical'||primary?.level==='warning'?primary.title:requiresWindow&&!needDate?'Necessidade real não confirmada.':'Nenhum alerta adicional identificado.'),nextAction:primary?.action??(t.next_action?.trim()?'Valide a providência registrada e registre seu resultado.':'Acompanhe novas atualizações; mantenha o andamento registrado.'),relations:effectiveRelations}
  return {level, headline, findings, needDate, etaDate, leadDays, needSource, etaSource, needTime, evidence, domain:DOMAIN_LABEL[domain], leadPolicy:physical,factors,triage}
}

/** Compatível com o código antigo: devolve só os alertas (crítico e atenção). */
export function analyzeTicket(t: TicketLike, today: string): IntelligenceFinding[] {
  return analyzeTicketFull(t, today).findings
    .filter((f): f is Finding & {level: 'critical' | 'warning'} => f.level === 'critical' || f.level === 'warning')
}

export const riskKey=(a:Analysis)=>a.level==='critical'?'critical':a.level==='warning'?'warning':a.triage?.classification==='Prazo não confirmado'?'info':'ok'
export const riskRank = (a: Analysis) => ({critical:0,warning:1,info:2,ok:3}[riskKey(a)])
export const operationalDate = (t: TicketLike, a: Analysis) => [a.needDate, t.due_date].filter((v): v is string => !!v).sort()[0] ?? null
// Analisa a fila inteira antes de aplicar filtros e paginação. RLS continua
// protegendo a consulta; as relações são restritas ao mesmo workspace.
export function analyzeTicketQueue(tickets:QueueTicket[],today:string):Map<string,Analysis>{
  const incidents=new Map(tickets.map(t=>[t.id,inspectOperation(t)]))
  const relations=correlateQueue(tickets,incidents)
  return new Map(tickets.map(t=>[t.id,analyzeTicketFull(t,today,incidents.get(t.id)??null,relations.get(t.id)??[])]))
}
export const ANALYSIS_SELECT = 'id,number,workspace_id,department,requester_name,title,description,equipment,category,attention,impact,dependencies,next_action,notes,opened_at,updated_at,due_date,scheduled_date,status,priority,assignee_id,urgent,needs_review,comments:ticket_comments(body,created_at),events:ticket_events(kind,detail,created_at)'
