export const days = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo']

export const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/

type ScheduleDay = {
  status: 'unset' | 'open' | 'closed'
  opens: string
  closes: string
  lunch: boolean
  lunchStart: string
  lunchEnd: string
}

// The administration stores structured schedules as these labelled lines.
export function parseHours(hours: string) {
  const week: ScheduleDay[] = days.map(() => ({
    status: 'unset', opens: '', closes: '', lunch: false, lunchStart: '', lunchEnd: '',
  }))
  if (!hours.trim()) return week
  for (const line of hours.split('\n')) {
    const [day, value, extra] = line.split(': ')
    const entry = week[days.indexOf(day ?? '')]
    if (!entry || entry.status !== 'unset' || extra !== undefined || !value) return null
    if (value === 'Fechado') entry.status = 'closed'
    else {
      const match = /^(\d\d:\d\d) às (\d\d:\d\d)(?: \(intervalo de (\d\d:\d\d) às (\d\d:\d\d)\))?$/.exec(value)
      const [, opens, closes, lunchStart, lunchEnd] = match ?? []
      if (!opens || !closes || !time.test(opens) || !time.test(closes) || closes <= opens) return null
      if (lunchStart && lunchEnd && (!time.test(lunchStart) || !time.test(lunchEnd) || !(opens < lunchStart && lunchStart < lunchEnd && lunchEnd < closes))) return null
      Object.assign(entry, { status: 'open', opens, closes, lunch: Boolean(lunchStart), lunchStart: lunchStart ?? '', lunchEnd: lunchEnd ?? '' })
    }
  }
  return week
}

const localClock = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

export function businessHoursStatus(hours: string | undefined, now: Date) {
  if (!hours) return null
  const week = parseHours(hours)
  const parts = localClock.formatToParts(now)
  const weekday = parts.find(({ type }) => type === 'weekday')?.value
  const today = week?.[days.findIndex((day) => day.toLocaleLowerCase('pt-BR') === weekday)]
  if (!today || today.status === 'unset') return null
  if (today.status === 'closed') return { open: false, label: 'Fechado hoje', schedule: 'Fechado hoje' }
  const current = parts.find(({ type }) => type === 'hour')?.value + ':' + parts.find(({ type }) => type === 'minute')?.value
  const interval = today.lunch && current >= today.lunchStart && current < today.lunchEnd
  const open = current >= today.opens && current < today.closes && !interval
  const schedule = today.lunch ? `${today.opens}–${today.lunchStart} / ${today.lunchEnd}–${today.closes}` : `${today.opens}–${today.closes}`
  return { open, label: open ? 'Aberto agora' : interval ? 'Em intervalo' : 'Fechado agora', schedule }
}

export function groupBusinessHours(hours: string) {
  const week = parseHours(hours)
  if (!week) return null
  const groups: { first: number; last: number; schedule: string }[] = []
  week.forEach((day, index) => {
    if (day.status === 'unset') return
    const schedule = day.status === 'closed' ? 'Fechado' : day.lunch
      ? `${day.opens}–${day.lunchStart} / ${day.lunchEnd}–${day.closes}` : `${day.opens}–${day.closes}`
    const last = groups.at(-1)
    if (last && last.last === index - 1 && last.schedule === schedule) last.last = index
    else groups.push({ first: index, last: index, schedule })
  })
  return groups.map(({ first, last, schedule }) => ({
    label: first === last ? days[first] : `${days[first]?.split('-')[0]} a ${days[last]?.split('-')[0]?.toLocaleLowerCase('pt-BR')}`,
    schedule,
  }))
}
