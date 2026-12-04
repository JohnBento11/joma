import {CLOSED, type Ticket, daysTo, fmt} from '@/lib/tickets'

export type IntelligenceFinding = {
  level: 'critical' | 'warning'
  title: string
  message: string
}

type DateMention = { date: string; phrase: string }

const normalize = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function dateFromMention(day: number, month: number | undefined, year: number | undefined, anchor: string, rollForward: boolean) {
  const base = new Date(anchor + 'T12:00:00Z')
  let y = year ?? base.getUTCFullYear()
  let m = month ? month - 1 : base.getUTCMonth()
  if (!month && !year && rollForward && day < base.getUTCDate()) {
    m += 1
    if (m > 11) { m = 0; y += 1 }
  }
  const date = new Date(Date.UTC(y, m, day))
  if (date.getUTCDate() !== day || date.getUTCMonth() !== m) return null
  return date.toISOString().slice(0, 10)
}

function collectMentions(text: string, kind: 'arrival' | 'required', anchor: string): DateMention[] {
  const source = normalize(text)
  const patterns = kind === 'arrival'
    ? [
        /(?:previsao\s+de\s+chegada|data\s+de\s+chegada|chegada|chega|chegara|chegue|recebimento|disponivel)[^.!?\n]{0,55}?(?:dia\s*)?(\d{1,2})(?:\/(\d{1,2})(?:\/(\d{2,4}))?)?/g,
      ]
    : [
        /(?:entrega|entregar|entregue|entregues|precisa(?:\s+estar|\s+ser)?|deve(?:\s+estar|\s+ser)?|colaborador\s+(?:precisa|deve)\s+receber)[^.!?\n]{0,55}?(?:ate\s*)?(?:dia\s*)?(\d{1,2})(?:\/(\d{1,2})(?:\/(\d{2,4}))?)?/g,
      ]

  const found: DateMention[] = []
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) {
      const day = Number(match[1])
      const month = match[2] ? Number(match[2]) : undefined
      let year = match[3] ? Number(match[3]) : undefined
      if (year !== undefined && year < 100) year += 2000
      if (!Number.isInteger(day) || day < 1 || day > 31) continue
      if (month !== undefined && (month < 1 || month > 12)) continue
      const date = dateFromMention(day, month, year, anchor, !month && !year)
      if (date) found.push({date, phrase: match[0].trim()})
    }
  }
  return found.sort((a, b) => a.date.localeCompare(b.date))
}

export function analyzeTicket(t: Ticket, today: string): IntelligenceFinding[] {
  if (CLOSED.includes(t.status)) return []
  const text = [
    t.title, t.description, t.equipment, t.category, t.attention,
    t.impact, t.dependencies, t.next_action,
    ...(t.comments ?? []).map(comment => comment.body),
  ].filter(Boolean).join(' ')
  const anchor = t.due_date ?? t.opened_at.slice(0, 10)
  const arrivals = collectMentions(text, 'arrival', anchor)
  const required = collectMentions(text, 'required', anchor)
  const arrival = arrivals.at(-1)
  const deadline = required.at(-1)
  const findings: IntelligenceFinding[] = []

  if (arrival && deadline && arrival.date > deadline.date) {
    const days = daysTo(arrival.date, deadline.date)
    findings.push({
      level: 'critical',
      title: 'Conflito de prazo identificado',
      message: `A chegada está prevista para ${fmt(arrival.date)}, mas a entrega/necessidade foi identificada para ${fmt(deadline.date)}. A previsão fica ${days} dia(s) depois do prazo necessário.`,
    })
  } else if (deadline && t.due_date && t.due_date > deadline.date) {
    findings.push({
      level: 'warning',
      title: 'Prazo operacional anterior ao vencimento do chamado',
      message: `O conteúdo indica necessidade até ${fmt(deadline.date)}, mas o chamado está previsto para vencer em ${fmt(t.due_date)}. O prazo do chamado não representa necessariamente o prazo real da operação.`,
    })
  }

  if (deadline && deadline.date < today) {
    findings.push({
      level: 'critical',
      title: 'Prazo operacional já passou',
      message: `O texto do chamado indica necessidade até ${fmt(deadline.date)}, mas essa data já passou e o chamado continua aberto.`,
    })
  }

  if (t.due_date && t.due_date < today) {
    findings.push({
      level: 'critical',
      title: 'Chamado vencido',
      message: `O prazo de atendimento registrado venceu em ${fmt(t.due_date)} e o chamado continua aberto.`,
    })
  }

  return findings
}
