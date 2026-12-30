import { browserOrigin } from '@/app/public-content'
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'
import useEmblaCarousel from 'embla-carousel-react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { IconButton } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { cn } from '@/shared/lib/utils'
import { WhatsAppIcon } from '@/modules/whatsapp/WhatsAppIcon'
import { whatsappQuote } from '@/modules/whatsapp/whatsapp'
import { PublicServicePhoto } from './PublicServicePhoto'
import { serviceMenuEntry } from './public-service-model'
import type { PublicService } from './public-service-model'

function FeaturedService({ service, number, priority }: { service: PublicService; number?: string; priority: boolean }) {
  const href = serviceMenuEntry(service).href
  const quote = whatsappQuote(number, { kind: 'service', name: service.name, url: new URL(href, browserOrigin).href })
  return <article className="service-feature grid min-w-0">
    <div className="service-feature-photo overflow-hidden bg-muted">
      <PublicServicePhoto image={service.images[0]} alt={service.images[0]?.alt ?? ''}
        sizes="(min-width: 1280px) 680px, (min-width: 768px) 57vw, 92vw" priority={priority} />
    </div>
    <div className="service-feature-info flex min-w-0 flex-col items-start justify-center">
      <h3 className="service-feature-title wrap-anywhere">{service.name}</h3>
      {service.summary && <p className="mt-3 max-w-prose line-clamp-5 text-body leading-relaxed text-brand-muted wrap-anywhere">{service.summary}</p>}
      <div className="service-feature-actions flex flex-wrap items-center gap-2">
        {quote && <a href={quote.href} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants(), 'service-feature-quote')} aria-label="Solicitar orçamento">
          <WhatsAppIcon /> <span className="sm:hidden">Orçamento</span><span className="hidden sm:inline">Solicitar orçamento</span>
        </a>}
        <Link to={href} aria-label={`Ver detalhes de ${service.name}`} className={cn(buttonVariants({ variant: 'outline' }), 'service-feature-details')}>
          <span className="sm:hidden">Detalhes</span><span className="hidden sm:inline">Ver detalhes</span> <ArrowRight aria-hidden="true" className="service-link-arrow" />
        </Link>
      </div>
    </div>
  </article>
}

function Carousel({ services, number }: { services: PublicService[]; number?: string }) {
  const [viewport, api] = useEmblaCarousel({ align: 'start', loop: false, duration: 30,
    watchFocus: false, breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } } })
  const indicators = useRef<HTMLDivElement>(null)
  const subscribe = useCallback((notify: () => void) => {
    if (!api) return () => {}
    api.on('select', notify).on('reInit', notify)
    return () => { api.off('select', notify).off('reInit', notify) }
  }, [api])
  const getSnapshot = useCallback(() => api?.selectedScrollSnap() ?? 0, [api])
  const selected = Math.min(useSyncExternalStore(subscribe, getSnapshot, () => 0), services.length - 1)
  const current = services[selected]
  const previous = selected > 0
  const next = selected < services.length - 1

  useEffect(() => {
    const rail = indicators.current
    const active = rail?.querySelector<HTMLButtonElement>('[aria-current="true"]')
    if (!rail || !active) return
    const limits = rail.getBoundingClientRect()
    const position = active.getBoundingClientRect()
    if (position.right > limits.right) rail.scrollLeft += position.right - limits.right
    else if (position.left < limits.left) rail.scrollLeft += position.left - limits.left
  }, [selected, services.length])

  function goTo(index: number) {
    if (index < 0 || index >= services.length) return
    api?.scrollTo(index, window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  }

  return <div className="service-feature-shell on-brand" role="group" aria-roledescription="carrossel" aria-label="Destaques de serviços">
    <div ref={viewport} className="service-feature-viewport overflow-hidden">
      <div className="service-feature-track">
        {services.map((service, index) => <div key={service.id} className="service-feature-slide" role="group"
          aria-roledescription="destaque" aria-label={`${index + 1} de ${services.length}`}
          aria-hidden={index !== selected} inert={index !== selected}>
          <FeaturedService service={service} number={number} priority={index === 0} />
        </div>)}
      </div>
    </div>
    <div className="service-carousel-controls" role="group" aria-label="Controles dos destaques" onKeyDown={(event) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        goTo(selected + (event.key === 'ArrowLeft' ? -1 : 1))
      }
    }}>
      <div ref={indicators} role="group" aria-label="Selecionar destaque" className="service-carousel-indicators">
        {services.map((service, index) => <button key={service.id} type="button" aria-label={`Mostrar destaque ${index + 1}: ${service.name}`}
          aria-current={index === selected ? 'true' : undefined} onClick={() => goTo(index)} className="service-carousel-indicator">
          <span aria-hidden="true" />
        </button>)}
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <span role="status" className="text-caption font-semibold text-brand-muted tabular-nums whitespace-nowrap">{selected + 1} de {services.length}<span className="sr-only"> — {current?.name}</span></span>
        <IconButton label="Destaque anterior" variant="outline" aria-disabled={!previous} onClick={() => goTo(selected - 1)} className="service-carousel-nav rounded-full"><ArrowLeft aria-hidden="true" /></IconButton>
        <IconButton label="Próximo destaque" variant="outline" aria-disabled={!next} onClick={() => goTo(selected + 1)} className="service-carousel-nav rounded-full"><ArrowRight aria-hidden="true" /></IconButton>
      </div>
    </div>
  </div>
}

export function FeaturedServicesCarousel({ services, number }: { services: PublicService[]; number?: string }) {
  if (!services.length) return null
  if (services.length === 1 && services[0]) return <div className="service-feature-shell on-brand"><FeaturedService service={services[0]} number={number} priority /></div>
  return <Carousel services={services} number={number} />
}
