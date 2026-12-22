import { ArrowUpRight, Camera, Clock3, MapPin, Phone, Users } from 'lucide-react'
import { WhatsAppIcon } from '@/modules/whatsapp/WhatsAppIcon'
import { Link, useLocation } from 'react-router'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { Button } from '@/shared/ui/button'
import { cn } from '@/shared/lib/utils'
import { groupBusinessHours } from '@/modules/company-settings/business-hours'
import { PublicContainer } from './PublicContainer'
import { publicRouteActive } from './public-navigation'
import type { PublicLayoutContext } from './public-navigation'

const footerLink = 'inline-flex min-h-11 min-w-0 items-center gap-2 rounded-sm text-body-sm text-brand-muted hover:text-on-brand hover:underline underline-offset-4'

export function PublicFooter({ links, contact, state, retry }: PublicLayoutContext) {
  const { phone, whatsapp, address, hours, mapHref, instagram, facebook } = contact
  const weeklyHours = hours ? groupBusinessHours(hours) : null
  const { pathname } = useLocation()
  return <footer className="public-footer on-brand">
    <PublicContainer>
      <div className="public-footer-grid grid gap-x-8 gap-y-8 py-9 sm:grid-cols-2 lg:py-12" data-groups={2 + Number(Boolean(phone || whatsapp || hours)) + Number(Boolean(address || mapHref))}>
        <div className="min-w-0">
          <Link to="/" aria-label="JDF · Voltar ao início" className="inline-flex min-h-11 items-center rounded-control">
            <BrandLogo variant="orange" surface="institutional" size="lg" decorative className="w-40 sm:w-44" />
          </Link>
          {(instagram || facebook) && <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
            {instagram && <a href={instagram} target="_blank" rel="noopener noreferrer" className={footerLink}><Camera aria-hidden="true" className="size-5 shrink-0" /> Instagram</a>}
            {facebook && <a href={facebook} target="_blank" rel="noopener noreferrer" className={footerLink}><Users aria-hidden="true" className="size-5 shrink-0" /> Facebook</a>}
          </div>}
        </div>
        <nav aria-label="Navegação do rodapé" className="min-w-0">
          <h2 className="public-footer-heading">Navegação</h2>
          <ul className="grid grid-cols-2 gap-x-3 sm:grid-cols-1">
            {links.map((route) => <li key={route.path} className="min-w-0">
              <Link to={route.path} aria-current={publicRouteActive(route, pathname) ? 'page' : undefined} className={footerLink + ' aria-[current=page]:font-semibold aria-[current=page]:text-on-brand aria-[current=page]:underline'}>{route.label}</Link>
            </li>)}
          </ul>
        </nav>
        {(phone || whatsapp || hours) && <section aria-labelledby="public-footer-contact" className="min-w-0">
          <h2 id="public-footer-contact" className="public-footer-heading">Atendimento</h2>
          {phone && <a href={phone.href} className={cn(footerLink, 'flex')}><Phone aria-hidden="true" className="size-5 shrink-0" /><span className="wrap-anywhere">{phone.label}</span></a>}
          {whatsapp && <a href={whatsapp.href} target="_blank" rel="noopener noreferrer" className={cn(footerLink, 'flex')}><WhatsAppIcon className="size-5 shrink-0" /><span className="min-w-0 wrap-anywhere"><span className="block text-caption">WhatsApp</span>{whatsapp.label}</span></a>}
          {hours && <div id="public-footer-hours" className="mt-3 flex items-start gap-2 text-body-sm text-brand-muted"><Clock3 aria-hidden="true" className="mt-0.5 size-5 shrink-0" /><div className="min-w-0"><h3 className="mb-2 text-label font-semibold text-on-brand">Horários</h3>
            {weeklyHours?.length ? <dl className="grid gap-2">{weeklyHours.map(({ label, schedule }) => <div key={label}><dt className="text-caption font-medium text-on-brand">{label}</dt><dd>{schedule}</dd></div>)}</dl>
              : <p className="whitespace-pre-line wrap-anywhere">{hours}</p>}
          </div></div>}
        </section>}
        {(address || mapHref) && <section aria-labelledby="public-footer-location" className="min-w-0">
          <h2 id="public-footer-location" className="public-footer-heading">Localização</h2>
          {address && <address className="flex items-start gap-2 text-body-sm text-brand-muted not-italic"><MapPin aria-hidden="true" className="mt-0.5 size-5 shrink-0" /><span className="min-w-0 whitespace-pre-line wrap-anywhere">{address}</span></address>}
          {mapHref && <a href={mapHref} target="_blank" rel="noopener noreferrer" className={footerLink + ' mt-2 font-semibold'}>Como chegar <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" /></a>}
        </section>}
      </div>
      {state.kind === 'error' && <div className="flex flex-wrap items-center gap-2 border-t border-brand-line py-3 text-body-sm text-brand-muted">
        <p role="status" className="flex-1">Informações de navegação temporariamente indisponíveis.</p><Button variant="ghost" onClick={retry}>Tentar novamente</Button>
      </div>}
      <div className="border-t border-brand-line py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-caption text-brand-muted">
        © {new Date().getFullYear()} JDF Materiais e Serviços Elétricos.
      </div>
    </PublicContainer>
  </footer>
}
