import { useEffect, useState } from 'react'
import { Clock3, MapPin, Phone } from 'lucide-react'
import { WhatsAppIcon } from '@/modules/whatsapp/WhatsAppIcon'
import { businessHoursStatus } from '@/modules/company-settings/business-hours'
import { cn } from '@/shared/lib/utils'
import { PublicContainer } from './PublicContainer'
import type { PublicContact } from './public-navigation'

const topbarLink = 'inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-sm whitespace-nowrap hover:text-interactive md:min-h-9 [&_svg]:size-3.5 [&_svg]:shrink-0'

export function PublicTopbar({ contact }: { contact: PublicContact }) {
  const [now, setNow] = useState(() => new Date())
  const { location, mapHref, phone, whatsapp, hours } = contact
  useEffect(() => {
    if (!hours) return
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    function refresh() { if (document.visibilityState === 'visible') setNow(new Date()) }
    document.addEventListener('visibilitychange', refresh)
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', refresh) }
  }, [hours])
  if (!location && !mapHref && !phone && !whatsapp && !hours) return null
  const status = businessHoursStatus(hours, now)
  const hasLocation = location || mapHref
  return <div className="public-topbar border-b border-border/55 bg-surface pt-[env(safe-area-inset-top)] text-caption text-muted-foreground">
    <PublicContainer className="flex min-w-0 items-center justify-between gap-3">
      <div className="flex min-w-0 flex-1 items-center gap-4 lg:gap-5">
        {hasLocation && <a href={mapHref ?? '#public-footer-location'} target={mapHref ? '_blank' : undefined} rel={mapHref ? 'noopener noreferrer' : undefined}
          title={location} className={topbarLink}><MapPin aria-hidden="true" /><span className="truncate">{location ?? 'Localização'}</span></a>}
        {phone && <a href={phone.href} className={cn(topbarLink, hasLocation && 'hidden lg:inline-flex')}><Phone aria-hidden="true" /><span className="truncate">{phone.label}</span></a>}
        {whatsapp && <a href={whatsapp.href} target="_blank" rel="noopener noreferrer" className={cn(topbarLink, (hasLocation || phone) && 'hidden xl:inline-flex')}><WhatsAppIcon /> WhatsApp</a>}
      </div>
      {hours && <a href="#public-footer-hours" className={cn(topbarLink, 'shrink-0')}>
        {status ? <><span aria-hidden="true" className={cn('size-2 rounded-full', status.open ? 'bg-success' : 'bg-muted-foreground')} />
          <span className={cn('font-semibold', status.open && 'text-success')}>{status.label}</span>
          {status.schedule !== status.label && <span className="hidden lg:inline">· Hoje {status.schedule}</span>}
        </> : <><Clock3 aria-hidden="true" /><span>Horários</span></>}
      </a>}
    </PublicContainer>
  </div>
}
