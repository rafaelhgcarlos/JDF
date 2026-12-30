import { useInitialContent } from '@/app/public-content'
import { useEffect, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { BeforeAfter } from '@/shared/ui/before-after'
import { ResponsivePhoto } from '@/shared/ui/responsive-photo'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import type { PublicPortfolioWork } from '@/modules/portfolio/public-portfolio-store'
import type { PublicService } from '@/modules/services/public-service-model'
import { PublicContainer } from './PublicContainer'

function RecentWork({ work, service, lead }: { work: PublicPortfolioWork; service?: PublicService; lead: boolean }) {
  const [first, second] = work.photos
  const comparison = first?.slot === 'beforeImage' && second?.slot === 'afterImage'
  const href = '/portfolio?' + new URLSearchParams({ trabalho: work.id })
  const sizes = lead ? '(min-width: 1280px) 740px, (min-width: 980px) 60vw, 94vw' : '(min-width: 1280px) 590px, (min-width: 640px) 48vw, 94vw'
  return <article className="home-work" data-lead={lead} data-comparison={comparison}>
    <div className="home-work-media">
      {comparison ? <BeforeAfter before={first.image} after={second.image} sizes={sizes} priority={false}
        className="home-work-comparison" allowPageScroll animateHint /> : first &&
        <div className="home-work-photo">
          <ResponsivePhoto image={first.image} alt={first.image.alt || work.title} sizes={sizes} />
          {first.slot !== 'image' && <span className="absolute start-3 top-3 rounded-control bg-black/75 px-2 py-1 text-caption font-semibold text-white">{first.label}</span>}
        </div>}
    </div>
    <div className="home-work-info">
      {service && <p className="home-work-service">{service.name}</p>}
      <h3><Link to={href} className="home-work-title">{work.title} <ArrowUpRight aria-hidden="true" /></Link></h3>
      {work.description && <p className="home-work-description">{work.description}</p>}
    </div>
  </article>
}

export function HomePortfolio({ services }: { services: PublicService[] }) {
  const initial = useInitialContent()?.portfolio
  const [state, setState] = useState<{ kind: 'loading' | 'error' } | { kind: 'ready'; entries: PublicPortfolioWork[] }>(initial ? { kind: 'ready', entries: initial.entries.filter((work) => work.photos.length > 0) } : { kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (import.meta.env.SSR) return
    let mounted = true
    let request = 0
    function load() {
      const current = ++request
      void import('@/modules/portfolio/public-portfolio-store').then(({ listRecentPortfolio }) => listRecentPortfolio()).then((entries) => {
        if (mounted && current === request) setState({ kind: 'ready', entries: entries.filter((work) => work.photos.length > 0) })
      }, () => {
        if (mounted && current === request) setState({ kind: 'error' })
      })
    }
    function refresh() { if (document.visibilityState === 'visible') load() }
    if (!initial || attempt) load()
    document.addEventListener('visibilitychange', refresh)
    return () => { mounted = false; document.removeEventListener('visibilitychange', refresh) }
  }, [attempt, initial])
  if (state.kind === 'loading') return <PublicContainer className="home-section" role="status" aria-label="Carregando trabalhos recentes">
    <Skeleton className="mb-6 h-9 w-52" /><Skeleton className="aspect-[16/9] w-full sm:aspect-[5/2]" />
  </PublicContainer>
  if (state.kind === 'error') return <PublicContainer className="home-content-notice">
    <p role="status">Trabalhos temporariamente indisponíveis.</p>
    <Button variant="outline" size="sm" onClick={() => { setState({ kind: 'loading' }); setAttempt((value) => value + 1) }}>Atualizar trabalhos</Button>
  </PublicContainer>
  if (state.kind !== 'ready' || !state.entries.length) return null
  const servicesById = new Map(services.map((service) => [service.id, service]))
  return <section className="home-section home-portfolio" aria-labelledby="home-portfolio-title">
    <PublicContainer>
      <div className="home-section-heading home-reveal">
        <div className="min-w-0">
          <h2 id="home-portfolio-title">Trabalhos recentes</h2>
          <p>Explore as instalações, os detalhes e as transformações nos trabalhos da JDF.</p>
        </div>
        <Link to="/portfolio" className="home-section-link">Ver portfólio completo <ArrowUpRight aria-hidden="true" /></Link>
      </div>
      <div className="home-work-grid home-reveal" data-count={state.entries.length}>
        {state.entries.map((work, index) => <RecentWork key={work.id} work={work} service={servicesById.get(work.serviceId)}
          lead={index === 0 && state.entries.length !== 2} />)}
      </div>
    </PublicContainer>
  </section>
}
