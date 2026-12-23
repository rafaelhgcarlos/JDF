import { ArrowUpRight, Clock3, MapPin, Phone, Wrench } from 'lucide-react'
import { Link } from 'react-router'
import type { ReactNode } from 'react'
import { WhatsAppIcon } from '@/modules/whatsapp/WhatsAppIcon'
import { groupBusinessHours } from '@/modules/company-settings/business-hours'
import type { PublicContact } from './public-navigation'
import { PublicContainer } from './PublicContainer'

type Fact = { icon: ReactNode; title: string; detail: string; href: string; external?: boolean; internal?: boolean }

export function HomeFacts({ contact, hasServices }: { contact: PublicContact; hasServices: boolean }) {
  const facts: Fact[] = []
  if (contact.whatsapp) facts.push({ icon: <WhatsAppIcon />, title: 'Orçamento pelo WhatsApp', detail: 'Fale com a JDF', href: contact.whatsapp.href, external: true })
  else if (contact.phone) facts.push({ icon: <Phone aria-hidden="true" />, title: 'Atendimento por telefone', detail: contact.phone.label, href: contact.phone.href })
  if (hasServices) facts.push({ icon: <Wrench aria-hidden="true" />, title: 'Serviços elétricos', detail: 'Conheça nossos serviços', href: '/servicos', internal: true })
  if (contact.location || contact.mapHref) facts.push({ icon: <MapPin aria-hidden="true" />, title: 'Visite a JDF', detail: contact.location ?? 'Veja como chegar',
    href: contact.mapHref ?? '#public-footer-location', external: Boolean(contact.mapHref) })
  if (contact.hours) {
    const groups = groupBusinessHours(contact.hours)
    const schedule = groups?.length === 1 ? `${groups[0]?.label} · ${groups[0]?.schedule}` : 'Consulte os horários da loja'
    facts.push({ icon: <Clock3 aria-hidden="true" />, title: 'Horários de atendimento', detail: schedule, href: '#public-footer-hours' })
  }
  if (!facts.length) return null
  return <section className="home-facts" aria-label="Atendimento e serviços da JDF">
    <PublicContainer>
      <ul className="home-facts-grid" data-count={facts.length}>
        {facts.map((fact) => {
          const content = <><span className="home-fact-icon">{fact.icon}</span>
            <span className="home-fact-copy"><strong>{fact.title}</strong><span>{fact.detail}</span></span>
            <ArrowUpRight className="home-fact-arrow" aria-hidden="true" /></>
          return <li key={fact.title} className="min-w-0">
            {fact.internal ? <Link to={fact.href} className="home-fact">{content}</Link>
              : <a href={fact.href} className="home-fact" target={fact.external ? '_blank' : undefined} rel={fact.external ? 'noopener noreferrer' : undefined}>{content}</a>}
          </li>
        })}
      </ul>
    </PublicContainer>
  </section>
}
