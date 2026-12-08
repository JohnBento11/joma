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
}

type CommentLike = {body: string; created_at: string}
export type TicketLike = Pick<Ticket,
  'title' | 'description' | 'equipment' | 'category' | 'attention' | 'impact' | 'dependencies' |
  'next_action' | 'notes' | 'opened_at' | 'updated_at' | 'due_date' | 'scheduled_date' | 'status'
> & {comments?: CommentLike[]}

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

type Hit = {date: string; context: string; after: string}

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
    const start = Math.max(prevEnd, o.index - 70)
    // o trecho não atravessa pontuação forte
    const piece = source.slice(start, o.end).split(/[.;!?\n]/).pop() ?? ''
    const after = source.slice(o.end, Math.min(source.length, o.end+65, out[out.indexOf(o)+1]?.index ?? source.length)).split(/[.;!?\n]/)[0]
    hits.push({date: o.date, context: piece, after})
    prevEnd = o.end
  }
  return hits
}

const ARRIVAL = /\b(previsao(?: de entrega| de chegada)?|previst[oa]s?|cheg(?:a|ar|ara|ada|am)|liberacao prevista|previsao de liberacao|previsao de conclusao|conclusao prevista|entrega do fornecedor|prazo de entrega do fornecedor|estimativa|estimad[oa]s?|disponibilidade prevista|transportadora informou|fornecedor informou)\b/g
const NEED = /\b(entregar|entrega do|entrega de|entrega ao|entregue ao|precis[ao](?:m)?|necessari[oa]|necessidade|deve estar|devem estar|tem que|tem de|admissao|admitid[oa]|inicio|iniciar|inicia|iniciara|comeca|comecara|comecar|entra|ingressa|ingresso|contratacao|novo funcionario|nova funcionaria|pront[oa]s?|instalar|instalad[oa]|configurar|usar|utilizar|evento|reuniao|treinamento|inauguracao)\b/g
type Role = 'need' | 'arrival' | 'unknown'
function roleOf(hit: Hit): Role {
  const {context,after} = hit
  // A palavra mais próxima da data é mais relevante que o assunto da frase inteira.
  // Ex.: "fornecedor avisou que o colaborador começa dia 16".
  const clause = context.replace(/\b(colaborador[ae]?|funcionario[ae]?)\b/g, ' ')
  const a = [...clause.matchAll(ARRIVAL)].at(-1)
  const n = [...clause.matchAll(NEED)].at(-1)
  if (/\b(sem previsao|previsao cancelada|nao ha previsao|nao tem previsao)\b/.test(clause)) return 'unknown'
  if (a && (!n || (a.index ?? 0) > (n.index ?? 0))) return 'arrival'
  if (n) return 'need'
  if (/\b(?:para|ate|pro) (?:o )?dia\b/.test(context)) return 'need'
  if (/\b(colaborador[ae]?|funcionario[ae]?)\b/.test(context) && /\b(inicia|comeca|entra|ingressa|precisa)\b/.test(after)) return 'need'
  if (/^\s*(?:e |sera |esta )?(?:a |o )?(?:admissao|inicio|inauguracao|treinamento)\b/.test(after)) return 'need'
  return 'unknown'
}

const EQUIPMENT_RE = /\b(notebook|laptop|computador|desktop|pc|maquina|monitor|tela|celular|smartphone|tablet|impressora|headset|fone|mouse|teclado|nobreak|equipamento|dock|webcam)\b/
const COMPUTER_RE = /\b(notebook|laptop|computador|desktop|pc|maquina)\b/

function backupSuggestion(text: string, needLabel: string, etaLabel: string) {
  if (/\b(acesso|senha|permissao|credencial|login|conta|usuario)\b/.test(text) && !EQUIPMENT_RE.test(text)) return 'Acione a equipe responsável por acessos e confirme se existe um procedimento temporário autorizado. Não compartilhe credenciais; alinhe a alternativa com o gestor.'
  if (COMPUTER_RE.test(text)) {
    return `Providencie agora um equipamento reserva (estoque, remanejado de outro setor ou emprestado) para cobrir de ${needLabel} até ${etaLabel}, e avise o colaborador e o gestor hoje. Se houver outro fornecedor ou item em estoque que chegue antes, vale trocar o pedido.`
  }
  if (EQUIPMENT_RE.test(text)) {
    return `Veja se há um item reserva ou emprestado para cobrir de ${needLabel} até ${etaLabel}, pergunte ao fornecedor se dá para antecipar e avise o solicitante hoje.`
  }
  return `Acione a equipe responsável para antecipar o atendimento ou combinar uma solução temporária entre ${needLabel} e ${etaLabel}. Avise o solicitante sobre o risco hoje.`
}

const RISK_WORDS = ['atrasad', 'nao chegou', 'sem previsao', 'indisponivel', 'cancelad', 'nao sera possivel', 'urgente', 'bloquead', 'impedid', 'sem equipamento', 'nao conseguimos', 'nao ha estoque', 'sem estoque', 'faltando']

const SEVERITY: Record<Level, number> = {critical: 0, warning: 1, info: 2, ok: 3}

export function analyzeTicketFull(t: TicketLike, today: string): Analysis {
  const empty: Analysis = {level: 'ok', headline: 'Chamado encerrado.', findings: [], needDate: null, etaDate: null, leadDays: null}
  if (CLOSED.includes(t.status)) return empty

  const opened = localDate(t.opened_at)
  const fieldsText = [t.title, t.description, t.impact, t.dependencies, t.notes, t.attention, t.next_action].filter(Boolean).join('. ')
  const comments = [...(t.comments ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at)) // mais novo primeiro

  // Comentários são lidos em ordem cronológica inversa. Uma atualização
  // explícita prevalece; ausência de data não apaga uma necessidade antiga.
  let needDate: string | null = t.scheduled_date ?? null
  let needSource = needDate ? 'Data necessária registrada' : undefined
  let etaDate: string | null = null
  let etaSource: string | undefined
  const sources = [
    ...comments.map(c => ({text:c.body, anchor:localDate(c.created_at), label:'Comentário de '+fmt(localDate(c.created_at))})),
    {text:fieldsText, anchor:opened, label:'Texto do chamado'},
  ]
  let etaUnknown = false
  const lastText = normalize(comments[0]?.body ?? '')
  const confirmedDelivery = /\b(?:ja |foi )?(?:entregue ao|entregue para|entregue e|atendido|atendida|liberado para|liberado ao|instalado e funcionando|configurado e entregue)\b/.test(lastText) && !/\b(?:nao|ainda|sera|deve|precisa|aguardando|previsao|previsto)\b/.test(lastText)
  for (const source of sources) {
    const hits = findDates(source.text,source.anchor)
    if (!needDate) {
      const needs = hits.filter(x => roleOf(x) === 'need')
      if (needs.length) {
        needDate = needs.map(x=>x.date).sort()[0]
        needSource = source.label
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
  const subject = normalize([t.title, t.equipment, t.category, t.description].filter(Boolean).join(' '))
  const leadDays = needDate ? daysTo(needDate, opened) : null
  const toNeed = needDate ? daysTo(needDate, today) : null
  const staleDays = daysTo(today, localDate(comments[0]?.created_at && comments[0].created_at > t.updated_at ? comments[0].created_at : t.updated_at))

  // A) A data em que o colaborador precisa já passou
  if (!confirmedDelivery && needDate && toNeed !== null && toNeed < 0) {
    findings.push({
      level: 'critical',
      title: 'A data em que o colaborador precisava já passou',
      message: `O colaborador precisava disso em ${dayLabel(needDate)} (há ${plural(-toNeed, 'dia', 'dias')}) e o chamado continua aberto.`,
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
        message: `O colaborador precisa em ${dayLabel(needDate)}, mas a previsão de chegada é ${dayLabel(etaDate)}. Há risco de ficar ${plural(gap, 'dia', 'dias')} sem atendimento.`,
        action: backupSuggestion(subject, fmt(needDate), fmt(etaDate)),
      })
    } else if (gap === 0 || gap === -1) {
      findings.push({
        level: 'warning',
        title: 'Margem muito curta entre a chegada e o uso',
        message: `A chegada está prevista para ${dayLabel(etaDate)} e o colaborador precisa em ${dayLabel(needDate)}. Qualquer atraso estoura o prazo.`,
        action: 'Peça confirmação do fornecedor perto da data e deixe um plano B pronto, como um equipamento reserva.',
      })
    } else {
      findings.push({
        level: 'ok',
        title: 'Chegada dentro do prazo',
        message: `A chegada está prevista para ${fmt(etaDate)}, ${plural(-gap, 'dia', 'dias')} antes de o colaborador precisar (${fmt(needDate)}).`,
      })
    }
  }

  // C) A previsão de chegada já passou
  if (!confirmedDelivery && etaDate && daysTo(etaDate, today) < 0 && !(needDate && daysTo(etaDate, needDate) > 0)) {
    findings.push({
      level: 'warning',
      title: 'A previsão de chegada já passou',
      message: `A previsão era ${fmt(etaDate)} e o chamado continua aberto.`,
      action: 'Confirme se chegou. Se chegou, avance o chamado. Se não, cobre o fornecedor e registre a nova previsão em um comentário.',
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
    } else if (leadDays < LEAD_DAYS_REQUIRED) {
      findings.push({
        level: leadDays <= 3 ? 'critical' : 'warning',
        title: `Aberto com pouca antecedência (${plural(leadDays, 'dia', 'dias')}, o combinado é ${LEAD_DAYS_REQUIRED})`,
        message: `O chamado foi aberto em ${dayLabel(opened)} para ${dayLabel(needDate)}. Com menos de ${LEAD_DAYS_REQUIRED} dias não sobra prazo normal de compra e entrega.`,
        action: etaDate
          ? 'Confira a previsão de chegada e prepare um plano B.'
          : 'Já pergunte ao fornecedor a previsão de chegada e deixe um equipamento reserva em vista. Avise o solicitante que o prazo foi menor que o combinado.',
      })
    }
  }

  // E) Depende de terceiro, tem data necessária e ninguém registrou previsão
  const waitingThird = t.status === 'aguardando_terceiro' || /\b(fornecedor|compra|pedido|terceiro)\b/.test(normalize([t.dependencies, t.attention].filter(Boolean).join(' ')))
  if (!confirmedDelivery && needDate && !etaDate && (waitingThird || etaUnknown) && toNeed !== null && toNeed >= 0 && toNeed <= 10) {
    findings.push({
      level: 'warning',
      title: 'Depende de terceiro e não há previsão de chegada registrada',
      message: `O colaborador precisa em ${dayLabel(needDate)} (faltam ${plural(toNeed, 'dia', 'dias')}), e eu não encontrei nenhuma previsão de chegada no chamado.`,
      action: 'Cobre o fornecedor e registre em um comentário, por exemplo: "Previsão de chegada dia 20/12".',
    })
  }

  // F) A data está perto e o chamado nem começou
  if (!confirmedDelivery && needDate && toNeed !== null && toNeed >= 0 && toNeed <= 3 && (t.status === 'novo' || t.status === 'pendente')) {
    findings.push({
      level: 'critical',
      title: 'A data está chegando e o chamado ainda não começou',
      message: `Faltam ${plural(toNeed, 'dia', 'dias')} para ${dayLabel(needDate)} e o status ainda é "${t.status === 'novo' ? 'novo' : 'pendente'}".`,
      action: 'Assuma o chamado agora e defina a próxima ação.',
    })
  }

  // G) Prazo do chamado vencido ou depois da data necessária
  if (!confirmedDelivery && t.due_date && t.due_date < today) {
    findings.push({
      level: 'critical',
      title: 'Prazo do chamado vencido',
      message: `O prazo registrado venceu em ${fmt(t.due_date)} e o chamado continua aberto.`,
      action: 'Atualize o prazo ou resolva o chamado.',
    })
  } else if (!confirmedDelivery && needDate && t.due_date && t.due_date > needDate) {
    findings.push({
      level: 'critical',
      title: 'Prazo de atendimento posterior à necessidade real',
      message: `O prazo do chamado é ${fmt(t.due_date)}, mas o colaborador precisa em ${fmt(needDate)}. O prazo registrado não representa a necessidade real.`,
      action: EQUIPMENT_RE.test(subject) ? 'Verifique estoque ou empréstimo temporário, confirme a previsão e alinhe o atendimento com o solicitante.' : 'Confirme se é possível antecipar o atendimento ou adotar uma alternativa temporária; alinhe com o solicitante.',
    })
  }

  if (confirmedDelivery) findings.push({level:'warning', title:'Atualização indica possível atendimento concluído', message:'O último comentário indica que a entrega ou atendimento já aconteceu, mas o chamado continua aberto.', action:'Confirme com o solicitante se o atendimento foi completo e, se estiver tudo certo, encerre o chamado.'})

  // H) Sem atualização
  const nearNeed = toNeed !== null && toNeed >= 0 && toNeed <= 7
  if ((staleDays >= 3) || (nearNeed && staleDays >= 2)) {
    findings.push({
      level: 'warning',
      title: `Sem atualização há ${plural(staleDays, 'dia', 'dias')}`,
      message: nearNeed ? `A data necessária está próxima (${fmt(needDate)}) e o chamado está parado.` : 'O chamado está parado há alguns dias.',
      action: 'Registre o andamento em um comentário ou atualize o status.',
    })
  }

  // I) O último comentário fala de problema
  const last = comments[0]
  {
    const body = normalize(last?.body || fieldsText).replace(/\b(?:sem atraso|nao (?:esta|esta mais|houve) atrasad[oa]|problema resolvido|desbloqueado)\b/g,'')
    if (!confirmedDelivery && RISK_WORDS.some(w => body.includes(w))) {
      findings.push({
        level: 'warning',
        title: 'O texto indica um possível impedimento',
        message: last ? 'A última atualização indica que algo pode estar travando o atendimento.' : 'A descrição ou observações indicam que algo pode estar travando o atendimento.',
        action: 'Confirme o impacto no prazo e alinhe uma alternativa com o responsável.',
      })
    }
  }

  // J) Não achei a data necessária em um chamado de equipamento
  if (!needDate) {
    findings.push({
      level: 'info',
      title: 'Não encontrei a data em que o colaborador precisa',
      message: 'Não identifiquei uma data de necessidade com segurança no texto. Isso não significa que não exista um prazo operacional.',
      action: 'Preencha "Data necessária" no chamado para eu acompanhar o prazo e avisar com antecedência.',
    })
  }

  findings.sort((a, b) => SEVERITY[a.level] - SEVERITY[b.level] || Number(b.title === 'Previsão posterior à necessidade real') - Number(a.title === 'Previsão posterior à necessidade real'))
  const hasCritical = findings.some(f => f.level === 'critical')
  const hasWarning = findings.some(f => f.level === 'warning')
  const level: Analysis['level'] = hasCritical ? 'critical' : hasWarning ? 'warning' : 'ok'

  let headline: string
  if (hasCritical) headline = findings.find(f => f.level === 'critical')!.title
  else if (hasWarning) headline = findings.find(f => f.level === 'warning')!.title
  else if (needDate && etaDate) headline = `Tudo certo: chega em ${fmt(etaDate)} e o colaborador precisa em ${fmt(needDate)}.`
  else if (needDate && toNeed !== null) headline = `Sem conflito de datas identificado: a necessidade é ${fmt(needDate)} (${toNeed === 0 ? 'hoje' : plural(toNeed, 'dia', 'dias')}).`
  else headline = 'Sem alerta identificado; data de necessidade não confirmada.'

  return {level, headline, findings, needDate, etaDate, leadDays, needSource, etaSource}
}

/** Compatível com o código antigo: devolve só os alertas (crítico e atenção). */
export function analyzeTicket(t: TicketLike, today: string): IntelligenceFinding[] {
  return analyzeTicketFull(t, today).findings
    .filter((f): f is Finding & {level: 'critical' | 'warning'} => f.level === 'critical' || f.level === 'warning')
}

export const riskRank = (a: Analysis) => (a.level === 'critical' ? 0 : a.level === 'warning' ? 1 : 2)
export const operationalDate = (t: TicketLike, a: Analysis) => [a.needDate, t.due_date].filter((v): v is string => !!v).sort()[0] ?? null
export const ANALYSIS_SELECT = 'id,number,title,description,equipment,category,attention,impact,dependencies,next_action,notes,opened_at,updated_at,due_date,scheduled_date,status,priority,comments:ticket_comments(body,created_at)'
