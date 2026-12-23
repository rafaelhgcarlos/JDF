import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { PublicServicePhoto } from './PublicServicePhoto'
import { serviceMenuEntry } from './public-service-model'
import type { PublicService } from './public-service-model'
import { cn } from '@/shared/lib/utils'

function cardSizes(total: number, index: number) {
  if (total === 1) return '(min-width: 640px) 416px, 92vw'
  const remainder = total % 3
  const wide = (remainder === 1 && index >= total - 4) || (remainder === 2 && index >= total - 2)
  return wide ? '(min-width: 1280px) 600px, (min-width: 960px) 47vw, (min-width: 640px) 46vw, 92vw'
    : '(min-width: 1280px) 390px, (min-width: 960px) 32vw, (min-width: 640px) 46vw, 92vw'
}

export function ServiceCardGrid({ services, eagerFirst = false }: { services: PublicService[]; eagerFirst?: boolean }) {
  return <div className="service-card-grid" data-single={services.length === 1} data-remainder={services.length % 3}>
    {services.map((service, index) => <ServiceTile key={service.id} service={service} sizes={cardSizes(services.length, index)} priority={eagerFirst && index === 0} />)}
  </div>
}

export function ServiceTile({ service, sizes, priority = false, className, immersive = false }: {
  service: PublicService; sizes: string; priority?: boolean; className?: string; immersive?: boolean
}) {
  const titleId = `service-title-${service.slug}`
  return <article className={cn('min-w-0', className)}>
    <Link to={serviceMenuEntry(service).href} aria-labelledby={titleId} className="service-tile group min-w-0 rounded-control">
      <div className="service-tile-photo aspect-[16/10] overflow-hidden rounded-control bg-muted">
        <PublicServicePhoto image={service.images[0]} alt={service.images[0]?.alt ?? ''} sizes={sizes} priority={priority} />
      </div>
      <div className="service-tile-info min-w-0">
        <h3 id={titleId} className="service-tile-title wrap-anywhere">{service.name}</h3>
        {service.summary && <p className="mt-2 line-clamp-3 max-w-prose text-body-sm leading-relaxed text-muted-foreground wrap-anywhere">{service.summary}</p>}
        <span className="service-tile-cta inline-flex items-center gap-1.5 text-label font-semibold text-interactive underline-offset-4 group-hover:underline"><span className={immersive ? 'sr-only' : undefined}>Conhecer serviço</span> <ArrowUpRight aria-hidden="true" className="service-link-arrow size-4" /></span>
      </div>
    </Link>
  </article>
}
