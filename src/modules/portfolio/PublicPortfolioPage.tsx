import { NavigationSeo } from '@/app/seo'
import { browserOrigin, useInitialContent } from '@/app/public-content'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, Check, ChevronRight, Expand } from 'lucide-react'
import { Link, useOutletContext, useSearchParams } from 'react-router'
import { motion, useReducedMotion } from 'motion/react'
import type { SlideImage } from 'yet-another-react-lightbox'
import type { PublicLayoutContext } from '@/modules/institutional/public-navigation'
import type { PublicService } from '@/modules/services/public-service-model'
import { WhatsAppIcon } from '@/modules/whatsapp/WhatsAppIcon'
import { whatsappQuote } from '@/modules/whatsapp/whatsapp'
import { NotFoundPage } from '@/app/NotFoundPage'
import { BeforeAfter } from '@/shared/ui/before-after'
import { Button } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { EmptyState, ErrorState } from '@/shared/ui/feedback'
import { ResponsivePhoto } from '@/shared/ui/responsive-photo'
import { ShareLink } from '@/shared/ui/share-link'
import { Skeleton } from '@/shared/ui/skeleton'
import { cn } from '@/shared/lib/utils'
import { PORTFOLIO_PAGE_SIZE } from './public-portfolio-model'
import type { PublicPortfolioPageResult, PublicPortfolioWork } from './public-portfolio-store'
import '@/modules/services/public-services.css'
import './public-portfolio.css'

const Lightbox = lazy(() => import('./PortfolioLightbox').then(({ PortfolioLightbox }) => ({ default: PortfolioLightbox })))
type PortfolioState = { kind: 'loading' | 'error' } | { kind: 'ready'; page: PublicPortfolioPageResult; loadingMore: boolean; moreError: boolean }
type WorkState = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; work: PublicPortfolioWork | null }

function PortfolioHeader({ failed = false }: { failed?: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [failed])
  return <>
    <nav aria-label="Caminho de navegação" className="mb-4 sm:mb-6">
      <ol className="flex items-center gap-2 text-body-sm text-muted-foreground">
        <li><Link to="/" className="inline-flex min-h-11 items-center rounded-sm hover:text-interactive hover:underline">Início</Link></li>
        <li aria-hidden="true"><ChevronRight className="size-4" /></li>
        <li aria-current="page" className="font-medium text-foreground">Portfólio</li>
      </ol>
    </nav>
    <header className="service-editorial-header">
      <h1 ref={heading} tabIndex={-1} className="service-editorial-title w-fit">{failed ? 'Seção temporariamente indisponível' : 'Portfólio'}</h1>
      {!failed && <p className="max-w-2xl text-body-lg leading-relaxed text-muted-foreground">Conheça trabalhos da JDF, acompanhe os detalhes das instalações e inspire-se para o seu próximo projeto.</p>}
    </header>
  </>
}

function PortfolioSkeleton({ count = PORTFOLIO_PAGE_SIZE, append = false }: { count?: number; append?: boolean }) {
  return <div role="status" aria-label={append ? 'Carregando mais trabalhos' : 'Carregando trabalhos'} className={cn('portfolio-grid', append && 'portfolio-append-skeleton')}>
    {Array.from({ length: count }, (_, index) => <div key={index} className="space-y-3" aria-hidden="true">
      <Skeleton className="aspect-[16/11] w-full" /><Skeleton className="h-4 w-1/3" /><Skeleton className="h-6 w-2/3" /><Skeleton className="h-4 w-full" />
    </div>)}
  </div>
}

function workUrl(id: string) {
  const url = new URL('/portfolio', browserOrigin)
  url.searchParams.set('trabalho', id)
  return url.href
}

function WorkQuote({ work, number }: { work: PublicPortfolioWork; number?: string }) {
  const quote = whatsappQuote(number, { kind: 'portfolio', name: work.title, url: workUrl(work.id) })
  if (!quote) return null
  return <a href={quote.href} target="_blank" rel="noopener noreferrer"
    className={cn(buttonVariants({ variant: 'outline' }), 'portfolio-quote w-fit max-w-full gap-2 whitespace-normal text-left')}>
    <WhatsAppIcon className="size-5! shrink-0" /> Quero um serviço semelhante
  </a>
}

function WorkTile({ work, service, lead, priority, number, onOpen }: {
  work: PublicPortfolioWork; service?: PublicService; lead: boolean; priority: boolean; number?: string
  onOpen: (workId: string, trigger: HTMLButtonElement) => void
}) {
  const [first, second] = work.photos
  const comparison = first?.slot === 'beforeImage' && second?.slot === 'afterImage'
  const sizes = lead ? '(min-width: 1280px) 800px, (min-width: 768px) 62vw, 94vw' : '(min-width: 1280px) 610px, (min-width: 768px) 48vw, 94vw'
  const label = 'Ampliar fotografias de ' + work.title
  const reducedMotion = useReducedMotion()
  return <motion.article className={cn('portfolio-work min-w-0', lead && 'portfolio-work-lead')}
    layout={reducedMotion ? false : 'position'} initial={typeof window === 'undefined' || reducedMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
    transition={{ duration: reducedMotion ? 0 : 0.24, ease: 'easeOut' }}>
    <div className="portfolio-stage">
      {comparison ? <>
        <BeforeAfter before={first.image} after={second.image} className="portfolio-comparison" sizes={sizes} priority={priority} allowPageScroll animateHint />
        <button type="button" className="portfolio-expand portfolio-compare-expand" aria-label={label} onClick={(event) => onOpen(work.id, event.currentTarget)}>
          <Expand aria-hidden="true" className="size-5" />
        </button>
      </> : first ? <button type="button" className="portfolio-single group block size-full overflow-hidden rounded-panel"
        aria-label={label} onClick={(event) => onOpen(work.id, event.currentTarget)}>
        <ResponsivePhoto image={first.image} alt={first.image.alt || work.title} sizes={sizes} priority={priority} />
        {first.slot !== 'image' && <span className="absolute start-3 top-3 rounded-control bg-black/75 px-2 py-1 text-caption font-semibold text-white">{first.label}</span>}
        <span className="portfolio-expand" aria-hidden="true"><Expand className="size-5" /></span>
      </button> : <ResponsivePhoto alt="" />}
    </div>
    <div className="portfolio-work-info">
      <div className="portfolio-work-meta">
        {service && <Link to={'/servicos/' + service.slug} className="inline-flex min-h-11 min-w-0 items-center text-interactive hover:underline wrap-anywhere">{service.name}</Link>}
        <ShareLink name={work.title} url={workUrl(work.id)} subject="trabalho" compact />
      </div>
      <h2 id={'portfolio-work-' + work.id} tabIndex={-1} className="portfolio-work-title wrap-anywhere">{work.title}</h2>
      {work.description && <p className={cn('whitespace-pre-line text-body-sm leading-relaxed text-muted-foreground wrap-anywhere', first && 'portfolio-work-description')}>{work.description}</p>}
      {number && <div className="portfolio-work-actions"><WorkQuote work={work} number={number} /></div>}
    </div>
  </motion.article>
}

function PortfolioGallery({ entries, services, number, hasMore = false, loadingMore = false, moreError = false, loadMore }: {
  entries: PublicPortfolioWork[]; services: PublicService[]; number?: string
  hasMore?: boolean; loadingMore?: boolean; moreError?: boolean; loadMore?: (focusNew?: boolean) => void
}) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const serviceMap = useMemo(() => new Map(services.map((service) => [service.id, service])), [services])
  const photos = useMemo(() => entries.flatMap((work) => work.photos.map((photo) => ({ work, photo }))), [entries])
  const slides = useMemo<SlideImage[]>(() => photos.map(({ work, photo }) => ({
      src: photo.image.url, width: photo.image.width, height: photo.image.height, alt: photo.image.alt || work.title,
      title: work.title + (photo.slot === 'image' ? '' : ' · ' + photo.label),
      description: (photo.caption || work.description || serviceMap.has(work.serviceId) || number) ? <div role="region" className="portfolio-slide-details" tabIndex={0} aria-label="Detalhes da fotografia"
        onPointerDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key)) event.stopPropagation() }}>
        {photo.caption && <p className="font-semibold">{photo.caption}</p>}
        {work.description && <p className="whitespace-pre-line">{work.description}</p>}
        {serviceMap.get(work.serviceId) && <p className="text-sm">{serviceMap.get(work.serviceId)?.name}</p>}
        <WorkQuote work={work} number={number} />
      </div> : undefined,
    })), [photos, serviceMap, number])

  function open(workId: string, button: HTMLButtonElement) {
    const index = photos.findIndex(({ work }) => work.id === workId)
    if (index < 0) return
    trigger.current = button
    setLightboxIndex(index)
  }

  function close() {
    setLightboxIndex(null)
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
  }

  function viewSlide(index: number) {
    setLightboxIndex(index)
    if (index === slides.length - 1 && hasMore && !loadingMore && !moreError) loadMore?.()
  }

  return <>
    <p className="sr-only" role="status">{entries.length} {entries.length === 1 ? 'trabalho exibido' : 'trabalhos exibidos'}</p>
    {entries.length ? <div className="portfolio-grid">
      {entries.map((work, index) => <WorkTile key={work.id} work={work} service={serviceMap.get(work.serviceId)}
        lead={!hasMore && entries.length % 2 === 1 && index === (entries.length < PORTFOLIO_PAGE_SIZE ? 0 : entries.length - 1)}
        priority={index === 0} number={number} onOpen={open} />)}
    </div> : <EmptyState className="mt-8" title="Nenhum trabalho disponível" description="Os trabalhos publicados para esta seleção aparecerão aqui." />}
    {loadingMore && <PortfolioSkeleton count={2} append />}
    {hasMore && <div className="portfolio-pagination">
      {moreError && <p role="alert" className="text-body-sm text-destructive-text">Não foi possível carregar mais trabalhos.</p>}
      <Button variant="outline" size="lg" loading={loadingMore} onClick={() => loadMore?.(true)}>
        {moreError ? 'Tentar carregar novamente' : 'Carregar mais trabalhos'} <ArrowDown aria-hidden="true" />
      </Button>
    </div>}
    {lightboxIndex !== null && slides.length > 0 && <Suspense fallback={<p role="status" className="text-body-sm text-muted-foreground">Carregando galeria ampliada…</p>}>
      <Lightbox slides={slides} index={lightboxIndex} onClose={close} onView={viewSlide} publicView
        pagination={hasMore && lightboxIndex === slides.length - 1 ? { loading: loadingMore, failed: moreError, onLoad: () => loadMore?.() } : undefined} />
    </Suspense>}
  </>
}

function PublishedPortfolio({ services, contact, retryMenus }: Pick<PublicLayoutContext, 'services' | 'contact' | 'retryMenus'>) {
  const [filter, setFilter] = useState('')
  const initial = useInitialContent()?.portfolio
  const [state, setState] = useState<PortfolioState>(initial
    ? { kind: 'ready', page: initial, loadingMore: false, moreError: false }
    : { kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const request = useRef(0)
  const loadingMore = useRef(false)

  useEffect(() => {
    if (import.meta.env.SSR) return
    const current = ++request.current
    async function load() {
      try {
        const { listPublishedPortfolio } = await import('./public-portfolio-store')
        const page = await listPublishedPortfolio({ serviceId: filter || undefined })
        if (current === request.current) setState({ kind: 'ready', page, loadingMore: false, moreError: false })
      } catch {
        if (current === request.current) setState({ kind: 'error' })
      }
    }
    if (!initial || attempt || filter) void load()
    return () => {
      if (request.current === current) request.current = current + 1
      loadingMore.current = false
    }
  }, [filter, attempt, initial])

  function selectService(id: string) {
    if (id === filter) return
    request.current++
    loadingMore.current = false
    setState({ kind: 'loading' })
    setFilter(id)
  }

  async function loadMore(focusNew = false) {
    if (import.meta.env.SSR) return
    if (state.kind !== 'ready' || !state.page.hasMore || !state.page.cursor || loadingMore.current) return
    const current = request.current
    loadingMore.current = true
    setState({ ...state, loadingMore: true, moreError: false })
    try {
      const { listPublishedPortfolio } = await import('./public-portfolio-store')
      const next = await listPublishedPortfolio({ serviceId: filter || undefined, cursor: state.page.cursor })
      if (current !== request.current) return
      const ids = new Set(state.page.entries.map(({ id }) => id))
      const added = next.entries.filter(({ id }) => !ids.has(id))
      setState({ kind: 'ready', page: { ...next, entries: [...state.page.entries, ...added] }, loadingMore: false, moreError: false })
      const focusWork = added[0] ?? (!next.hasMore ? state.page.entries.at(-1) : undefined)
      if (focusNew && focusWork) {
        const id = 'portfolio-work-' + focusWork.id
        requestAnimationFrame(() => {
          if (current === request.current) document.getElementById(id)?.focus({ preventScroll: true })
        })
      }
    } catch {
      if (current === request.current) setState({ ...state, loadingMore: false, moreError: true })
    } finally {
      if (current === request.current) loadingMore.current = false
    }
  }

  const availableServices = services.kind === 'ready' ? services.entries : []
  const showFilters = filter !== '' || availableServices.length > 0 && (state.kind !== 'ready' || state.page.entries.length > 0 || state.page.hasMore)

  return <>
    {showFilters && <div role="group" aria-label="Filtrar por serviço" className="portfolio-filters">
      {[{ id: '', name: 'Todos os trabalhos' }, ...availableServices].map(({ id, name }) => <Button key={id} variant="ghost" size="sm"
        aria-pressed={filter === id} className="portfolio-filter" onClick={() => selectService(id)}>
        <span className="portfolio-filter-check" aria-hidden="true">{filter === id && <Check className="size-4" />}</span>{name}
      </Button>)}
    </div>}
    {state.kind === 'loading' && <PortfolioSkeleton />}
    {state.kind === 'error' && <ErrorState className="mt-8" title="Não foi possível carregar os trabalhos" description="Tente novamente em instantes."
      action={<Button onClick={() => { setState({ kind: 'loading' }); setAttempt((value) => value + 1) }}>Tentar novamente</Button>} />}
    {state.kind === 'ready' && <>
      {state.page.entries.length > 0 && services.kind === 'error' && <p className="mt-4 flex flex-wrap items-center gap-2 text-body-sm text-muted-foreground" role="status">
        Não foi possível identificar os serviços relacionados. <Button variant="outline" size="sm" onClick={retryMenus}>Recarregar serviços</Button>
      </p>}
      <PortfolioGallery entries={state.page.entries} services={availableServices} number={contact.whatsapp?.label}
        hasMore={state.page.hasMore} loadingMore={state.loadingMore} moreError={state.moreError} loadMore={loadMore} />
    </>}
  </>
}

function SharedPortfolioWork({ id, services, contact }: { id: string } & Pick<PublicLayoutContext, 'services' | 'contact'>) {
  const initial = useInitialContent()?.work
  const { state: settings } = useOutletContext<PublicLayoutContext>()
  const [state, setState] = useState<WorkState>(initial === undefined ? { kind: 'loading' } : { kind: 'ready', work: initial })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (import.meta.env.SSR) return
    let active = true
    if (initial !== undefined && !attempt) return
    void import('./public-portfolio-store').then(({ getPublishedPortfolioWork }) => getPublishedPortfolioWork(id)).then((work) => {
      if (active) setState({ kind: 'ready', work })
    }).catch(() => { if (active) setState({ kind: 'error' }) })
    return () => { active = false }
  }, [id, attempt, initial])
  return <>
    {!import.meta.env.SSR && import.meta.env.PROD && settings.kind === 'ready' && state.kind === 'ready' &&
      <NavigationSeo content={{ settings: settings.settings, services: [], products: [], work: state.work }} />}
    <Link to="/portfolio" className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-interactive hover:underline">
      <ArrowLeft aria-hidden="true" className="size-4" /> Ver todos os trabalhos
    </Link>
    {state.kind === 'loading' ? <PortfolioSkeleton count={1} /> : state.kind === 'error' ?
      <ErrorState className="mt-4" title="Não foi possível carregar o trabalho" description="Tente novamente em instantes."
        action={<Button onClick={() => { setState({ kind: 'loading' }); setAttempt((value) => value + 1) }}>Tentar novamente</Button>} />
      : state.work ? <PortfolioGallery entries={[state.work]} services={services.kind === 'ready' ? services.entries : []} number={contact.whatsapp?.label} />
      : <EmptyState className="mt-4" title="Trabalho indisponível" description="Explore os trabalhos disponíveis no portfólio da JDF." />}
  </>
}

export function PublicPortfolioPage() {
  const { state, links, services, contact, retry, retryMenus } = useOutletContext<PublicLayoutContext>()
  const [params] = useSearchParams()
  const sharedId = params.get('trabalho')
  if (state.kind === 'ready' && !links.some(({ id }) => id === 'portfolio')) return <NotFoundPage neutral />
  return <section className="portfolio-page min-w-0" aria-label="Portfólio da JDF">
    <PortfolioHeader key={sharedId ?? ''} failed={state.kind === 'error'} />
    {state.kind === 'loading' ? <PortfolioSkeleton count={sharedId === null ? PORTFOLIO_PAGE_SIZE : 1} /> : state.kind === 'error'
      ? <ErrorState className="mt-8" title="Não foi possível carregar as informações" description="Tente novamente em instantes." action={<Button onClick={retry}>Tentar novamente</Button>} />
      : sharedId !== null ? <SharedPortfolioWork key={sharedId} id={sharedId} services={services} contact={contact} />
      : <PublishedPortfolio services={services} contact={contact} retryMenus={retryMenus} />}
  </section>
}
