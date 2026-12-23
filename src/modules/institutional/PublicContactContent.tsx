import { ArrowRight, ArrowUpRight, Camera, Phone, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { WhatsAppIcon } from '@/modules/whatsapp/WhatsAppIcon'
import { EmptyState } from '@/shared/ui/feedback'
import { buttonVariants } from '@/shared/ui/button-variants'
import { ContactHours } from './ContactHours'
import { ContactLocation } from './ContactLocation'
import type { PublicContact } from './public-navigation'

function ContactChannel({ icon, label, detail, href, external, primary }: {
  icon: ReactNode; label: string; detail?: string; href: string; external?: boolean; primary?: boolean
}) {
  return <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}
    className="contact-channel" data-primary={Boolean(primary)}>
    <span className="contact-channel-icon">{icon}</span>
    <span className="contact-channel-text"><strong>{label}</strong>{detail && <span>{detail}</span>}</span>
    {external ? <ArrowUpRight className="contact-channel-arrow" aria-hidden="true" /> : <ArrowRight className="contact-channel-arrow" aria-hidden="true" />}
  </a>
}

export function PublicContactContent({ contact }: { contact: PublicContact }) {
  const { whatsapp, phone, address, mapHref, hours, instagram, facebook } = contact
  const hasChannels = Boolean(whatsapp || phone || instagram || facebook)
  const hasLocation = Boolean(address || mapHref)
  if (!hasChannels && !hasLocation && !hours) return <EmptyState title="Os canais de atendimento ainda não estão disponíveis."
    action={<Link to="/sobre" className={buttonVariants({ variant: 'outline' })}>Conheça a JDF <ArrowRight aria-hidden="true" /></Link>} className="mt-8" />

  return <div className="contact-grid" data-location={hasLocation} data-channels={hasChannels} data-hours={Boolean(hours)}>
    {hasChannels && <section className="contact-channels" aria-labelledby="contact-channels-title">
      <h2 id="contact-channels-title" className="text-h3">Fale com a JDF</h2>
      <div className="contact-channel-list">
        {whatsapp && <ContactChannel primary href={whatsapp.href} external label="WhatsApp" detail={whatsapp.label} icon={<WhatsAppIcon />} />}
        {phone && <ContactChannel href={phone.href} label="Ligar para a loja" detail={phone.label} icon={<Phone aria-hidden="true" />} />}
        {instagram && <ContactChannel href={instagram} external label="Instagram" icon={<Camera aria-hidden="true" />} />}
        {facebook && <ContactChannel href={facebook} external label="Facebook" icon={<Users aria-hidden="true" />} />}
      </div>
    </section>}
    {hasLocation && <ContactLocation address={address} mapHref={mapHref} />}
    {hours && <ContactHours hours={hours} />}
  </div>
}
