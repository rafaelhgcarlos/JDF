import { ArrowUpRight, Camera, Clock3, MapPin, MessageCircle, Phone, Users } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { Button } from '@/shared/ui/button'
import { Container } from '@/shared/ui/layout'
import { cn } from '@/shared/lib/utils'
import type { PublicLayoutContext } from './public-navigation'

const footerLink = 'inline-flex min-h-11 min-w-0 items-center gap-2 rounded-sm text-body-sm text-brand-muted hover:text-on-brand hover:underline underline-offset-4'

export function PublicFooter({ links, contact, state, retry }: PublicLayoutContext) {
  const { phone, whatsapp, address, hours, mapHref, instagram, facebook } = contact
  return <footer className="public-footer on-brand">
    <Container>
      <div className="grid gap-x-9 gap-y-8 py-10 sm:grid-cols-2 lg:[grid-template-columns:repeat(auto-fit,minmax(180px,1fr))] lg:py-14">
        <div className="min-w-0">
          <Link to="/" aria-label="JDF · Voltar ao início" className="inline-flex min-h-11 items-center rounded-control">
            <BrandLogo variant="orange" surface="institutional" size="lg" decorative className="w-40 sm:w-44" />
          </Link>
          {(instagram || facebook) && <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
            {instagram && <a href={instagram} target="_blank" rel="noopener noreferrer" className={footerLink}><Camera aria-hidden="true" className="size-5 shrink-0" /> Instagram</a>}
            {facebook && <a href={facebook} target="_blank" rel="noopener noreferrer" className={footerLink}><Users aria-hidden="true" className="size-5 shrink-0" /> Facebook</a>}
          </div>}
        </div>
        <nav aria-label="Navegação do rodapé" className="min-w-0">
          <h2 className="mb-2 text-h5">Navegação</h2>
          <ul className="grid grid-cols-2 gap-x-3 sm:grid-cols-1">
            {links.map(({ path, label }) => <li key={path} className="min-w-0">
              <NavLink to={path} end={path === '/'} className={footerLink + ' aria-[current=page]:font-semibold aria-[current=page]:text-on-brand aria-[current=page]:underline'}>{label}</NavLink>
            </li>)}
          </ul>
        </nav>
        {(phone || whatsapp) && <section aria-labelledby="public-footer-contact" className="min-w-0">
          <h2 id="public-footer-contact" className="mb-2 text-h5">Atendimento</h2>
          {phone && <a href={phone.href} className={cn(footerLink, 'flex')}><Phone aria-hidden="true" className="size-5 shrink-0" /><span className="wrap-anywhere">{phone.label}</span></a>}
          {whatsapp && <a href={whatsapp.href} target="_blank" rel="noopener noreferrer" className={cn(footerLink, 'flex')}><MessageCircle aria-hidden="true" className="size-5 shrink-0" /><span className="min-w-0 wrap-anywhere"><span className="block text-caption">WhatsApp</span>{whatsapp.label}</span></a>}
        </section>}
        {(address || hours || mapHref) && <section aria-labelledby="public-footer-location" className="min-w-0 space-y-3">
          <h2 id="public-footer-location" className="text-h5">{hours && (address || mapHref) ? 'Horários e localização' : hours ? 'Horários' : 'Localização'}</h2>
          {hours && <p className="flex items-start gap-2 text-body-sm text-brand-muted"><Clock3 aria-hidden="true" className="mt-0.5 size-5 shrink-0" /><span className="min-w-0 whitespace-pre-line wrap-anywhere">{hours}</span></p>}
          {address && <address className="flex items-start gap-2 text-body-sm text-brand-muted not-italic"><MapPin aria-hidden="true" className="mt-0.5 size-5 shrink-0" /><span className="min-w-0 whitespace-pre-line wrap-anywhere">{address}</span></address>}
          {mapHref && <a href={mapHref} target="_blank" rel="noopener noreferrer" className={footerLink + ' font-semibold'}>Como chegar <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" /></a>}
        </section>}
      </div>
      {state.kind === 'error' && <div className="flex flex-wrap items-center gap-2 border-t border-brand-line py-3 text-body-sm text-brand-muted">
        <p role="status" className="flex-1">Informações de navegação temporariamente indisponíveis.</p><Button variant="ghost" onClick={retry}>Tentar novamente</Button>
      </div>}
      <div className="border-t border-brand-line py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-caption text-brand-muted">
        © {new Date().getFullYear()} JDF Materiais e Serviços Elétricos.
      </div>
    </Container>
  </footer>
}
