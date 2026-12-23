import { useEffect, useState } from 'react'
import { Clock3 } from 'lucide-react'
import { businessHoursStatus, businessWeekday, days, daySchedule, nextBusinessOpening, parseHours } from '@/modules/company-settings/business-hours'

export function ContactHours({ hours }: { hours: string }) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const refresh = () => setNow(new Date())
    const timer = window.setInterval(refresh, 30_000)
    document.addEventListener('visibilitychange', refresh)
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', refresh) }
  }, [])

  const week = parseHours(hours)
  const today = businessWeekday(now)
  const status = businessHoursStatus(hours, now)
  const next = !status?.open && nextBusinessOpening(hours, now)
  return <section className="contact-hours" aria-labelledby="contact-hours-title">
    <div className="contact-section-heading"><Clock3 aria-hidden="true" /><h2 id="contact-hours-title">Horários de atendimento</h2></div>
    {(status || next) && <div className="contact-hours-summary" role="status">
      {status && <p className="contact-hours-status" data-open={status.open}><span aria-hidden="true" />{status.label}</p>}
      {status?.open && status.closesAt && <p className="text-body-sm text-muted-foreground">Atendimento até <strong className="font-semibold text-foreground">{status.closesAt}</strong></p>}
      {next && <p className="text-body-sm text-muted-foreground">Próxima abertura{next.incomplete ? ' informada' : ''}: <strong className="font-semibold text-foreground">{next.day}, às {next.time}</strong></p>}
    </div>}
    {week ? <dl className="contact-week">
      {week.map((day, index) => day.status !== 'unset' && <div key={days[index]} className="contact-week-row" data-today={today === index}>
        <dt>{days[index]} {today === index && <span className="contact-today">Hoje</span>}</dt>
        <dd>{daySchedule(day)}</dd>
      </div>)}
    </dl> : <p className="whitespace-pre-line wrap-anywhere text-muted-foreground">{hours}</p>}
  </section>
}
