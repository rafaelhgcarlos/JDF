import { lazy, Suspense, useEffect, useRef } from 'react'
import { useNavigationType, useOutletContext } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import lightning from '@/assets/brand/jdf-lightning-isolated.webp'
import { BannerSkeleton, BannerVisual } from '@/modules/banners/BannerVisual'
import { institutionalBanner, safeBannerDestination } from '@/modules/banners/banner-model'
import { WhatsAppIcon } from '@/modules/whatsapp/WhatsAppIcon'
import { Button } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { Skeleton } from '@/shared/ui/skeleton'
import { cn } from '@/shared/lib/utils'
import { HomeFacts } from './HomeFacts'
import { PublicContainer } from './PublicContainer'
import { publicRouteActive } from './public-navigation'
import type { PublicLayoutContext } from './public-navigation'
import '@/modules/banners/banner-showcase.css'
import './home.css'

const PublicBanners = lazy(() => import('@/modules/banners/PublicBanners').then(({ PublicBanners }) => ({ default: PublicBanners })))
const HomeServices = lazy(() => import('./HomeServices').then(({ HomeServices }) => ({ default: HomeServices })))
const HomePortfolio = lazy(() => import('./HomePortfolio').then(({ HomePortfolio }) => ({ default: HomePortfolio })))

function SectionSkeleton({ label }: { label: string }) {
  return <PublicContainer className="home-section" role="status" aria-label={label}>
    <Skeleton className="mb-6 h-9 w-56" />
    <Skeleton className="aspect-[16/10] w-full sm:aspect-[5/2]" />
  </PublicContainer>
}

function HomeQuote({ quote }: { quote: NonNullable<PublicLayoutContext['contact']['whatsapp']> }) {
  return <section className="home-quote on-brand" aria-labelledby="home-quote-title">
    <PublicContainer className="home-quote-inner">
      <div className="home-quote-copy home-reveal">
        <h2 id="home-quote-title">Vamos conversar sobre seu projeto?</h2>
        <p>Conte à JDF o que você precisa. Peça um orçamento de materiais e serviços elétricos pelo WhatsApp.</p>
        <a href={quote.href} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ size: 'lg' }), 'home-quote-cta')}>
          <WhatsAppIcon className="size-5!" /> Pedir orçamento <ArrowUpRight aria-hidden="true" />
        </a>
      </div>
      <img className="home-quote-mark" src={lightning} width={188} height={443} alt="" loading="lazy" decoding="async" />
    </PublicContainer>
  </section>
}

export function HomePage() {
  const heading = useRef<HTMLHeadingElement>(null)
  const navigationType = useNavigationType()
  const { state, links, contact, services, retryMenus } = useOutletContext<PublicLayoutContext>()
  const settings = state.kind === 'ready' ? state.settings : state.kind === 'loading' ? undefined : null
  const name = settings?.name?.trim() || 'JDF Materiais e Serviços Elétricos'
  const showBanners = state.kind === 'ready' && settings?.sections?.banners !== false
  const showServices = links.some(({ id }) => id === 'services')
  const showPortfolio = links.some(({ id }) => id === 'portfolio')
  const availableServices = showServices && services.kind === 'ready' ? services.entries : []
  const fallback = { ...institutionalBanner, ...(contact.whatsapp
    ? { buttonLabel: 'Pedir orçamento', destination: contact.whatsapp.href }
    : availableServices.length ? { buttonLabel: 'Conhecer serviços', destination: '/servicos' } : {}) }

  useEffect(() => {
    if (navigationType !== 'POP') {
      heading.current?.focus({ preventScroll: true })
    }
  }, [navigationType])

  function allowDestination(destination: string) {
    const safe = safeBannerDestination(destination)
    if (!safe) return false
    const url = new URL(safe, window.location.origin)
    if (url.origin !== window.location.origin) return true
    return links.some((route) => publicRouteActive(route, url.pathname))
  }

  return (
    <div className="home-page min-w-0 w-full">
      <h1 ref={heading} tabIndex={-1} className="sr-only">{name}</h1>
      <div className="home-hero">
        {state.kind === 'loading' ? <BannerSkeleton /> : showBanners ?
          <Suspense fallback={<BannerSkeleton />}><PublicBanners fallback={fallback} allowDestination={allowDestination} /></Suspense>
          : <section aria-label="Apresentação da JDF" className="banner-showcase on-brand">
            <div className="banner-showcase-frame"><BannerVisual banner={fallback} priority /></div>
          </section>}
      </div>
      <HomeFacts contact={contact} hasServices={availableServices.length > 0} />
      {/* A US-023 pode inserir as categorias e os destaques aqui, quando settings.catalogEnabled estiver ativo. */}
      {showServices && (services.kind === 'loading' || services.kind === 'idle') && <SectionSkeleton label="Carregando serviços" />}
      {showServices && services.kind === 'error' && <PublicContainer className="home-content-notice">
        <p role="status">Serviços temporariamente indisponíveis.</p>
        <Button variant="outline" size="sm" onClick={retryMenus}>Atualizar serviços</Button>
      </PublicContainer>}
      {availableServices.length > 0 && <Suspense fallback={<SectionSkeleton label="Carregando serviços" />}>
        <HomeServices services={availableServices} />
      </Suspense>}
      {showPortfolio && <Suspense fallback={<SectionSkeleton label="Carregando trabalhos recentes" />}>
        <HomePortfolio services={availableServices} />
      </Suspense>}
      {contact.whatsapp && <HomeQuote quote={contact.whatsapp} />}
    </div>
  )
}
