import { useCallback, useSyncExternalStore } from 'react'
import useEmblaCarousel from 'embla-carousel-react'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { IconButton } from '@/shared/ui/button'
import { ServiceTile } from '@/modules/services/ServiceCardGrid'
import type { PublicService } from '@/modules/services/public-service-model'
import { PublicContainer } from './PublicContainer'
import '@/modules/services/public-services.css'

export function HomeServices({ services }: { services: PublicService[] }) {
  const featured = services.filter((service) => service.featured)
  const entries = (featured.length ? featured : services).slice(0, 6)
  const [viewport, api] = useEmblaCarousel({ align: 'start', loop: false, containScroll: 'trimSnaps', duration: 32,
    breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } } })
  const subscribe = useCallback((notify: () => void) => {
    if (!api) return () => {}
    api.on('select', notify).on('reInit', notify)
    return () => { api.off('select', notify).off('reInit', notify) }
  }, [api])
  const canScrollPrevious = useCallback(() => api?.canScrollPrev() ?? false, [api])
  const canScrollNext = useCallback(() => api?.canScrollNext() ?? false, [api])
  const previous = useSyncExternalStore(subscribe, canScrollPrevious, () => false)
  const next = useSyncExternalStore(subscribe, canScrollNext, () => false)
  if (!entries.length) return null

  function move(direction: -1 | 1) {
    const jump = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    if (direction < 0 && previous) api?.scrollPrev(jump)
    else if (direction > 0 && next) api?.scrollNext(jump)
  }
  return <section className="home-section home-services" aria-labelledby="home-services-title">
    <PublicContainer>
      <div className="home-section-heading home-reveal">
        <div className="min-w-0">
          <h2 id="home-services-title">{featured.length ? 'Serviços em destaque' : 'Nossos serviços'}</h2>
          <p>Conheça os serviços da JDF e encontre o atendimento para o seu projeto.</p>
        </div>
        <div className="home-heading-actions">
          <Link to="/servicos" className="home-section-link">Ver todos os serviços <ArrowUpRight aria-hidden="true" /></Link>
          {(previous || next) && <div role="group" aria-label="Navegação dos serviços" className="flex shrink-0 gap-1" onKeyDown={(event) => {
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
              event.preventDefault()
              move(event.key === 'ArrowLeft' ? -1 : 1)
            }
          }}>
            <IconButton label="Serviço anterior" variant="outline" aria-disabled={!previous} onClick={() => move(-1)} className="home-rail-control"><ArrowLeft aria-hidden="true" /></IconButton>
            <IconButton label="Próximo serviço" variant="outline" aria-disabled={!next} onClick={() => move(1)} className="home-rail-control"><ArrowRight aria-hidden="true" /></IconButton>
          </div>}
        </div>
      </div>
      <div ref={viewport} className="home-service-viewport home-reveal" role="group" aria-label="Destaques de serviços">
        <div className="home-service-rail" data-count={entries.length}>
          {entries.map((service) => <ServiceTile key={service.id} service={service} className="home-service-slide" immersive
            sizes={entries.length === 1 ? '(min-width: 1280px) 1216px, 94vw' : entries.length === 2 ? '(min-width: 1280px) 610px, (min-width: 640px) 48vw, 88vw' : '(min-width: 1280px) 400px, (min-width: 1024px) 32vw, (min-width: 640px) 48vw, 88vw'} />)}
        </div>
      </div>
    </PublicContainer>
  </section>
}
