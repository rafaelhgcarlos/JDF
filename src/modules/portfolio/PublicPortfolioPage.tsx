import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Check, ChevronRight, Expand } from 'lucide-react'
import { Link, useOutletContext } from 'react-router'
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
import { Skeleton } from '@/shared/ui/skeleton'
import { cn } from '@/shared/lib/utils'
import { listPublishedPortfolio } from './public-portfolio-store'
import type { PublicPortfolioWork } from './public-portfolio-store'
import '@/modules/services/public-services.css'
import './public-portfolio.css'

const Lightbox = lazy(() => import('./PortfolioLightbox').then(({ PortfolioLightbox }) => ({ default: PortfolioLightbox })))
type PortfolioState = { kind: 'loading' | 'error' } | { kind: 'ready'; entries: PublicPortfolioWork[] }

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

function PortfolioSkeleton() {
  return <div role="status" aria-label="Carregando trabalhos" className="portfolio-grid mt-6">
    {[0, 1].map((index) => <div key={index} className="space-y-3"><Skeleton className="aspect-[16/10] w-full" /><Skeleton className="h-6 w-2/3" /><Skeleton className="h-4 w-1/3" /></div>)}
  </div>
}

function WorkQuote({ work, number }: { work: PublicPortfolioWork; number?: string }) {
  const quote = whatsappQuote(number, { kind: 'portfolio', name: work.title, url: new URL('/portfolio', window.location.origin).href })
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
  return <article className={cn('portfolio-work min-w-0', lead && 'portfolio-work-lead')}>
    <div className="portfolio-stage">
      {comparison ? <>
        <BeforeAfter before={first.image} after={second.image} className="portfolio-comparison" sizes={sizes} priority={priority} />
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
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption font-medium text-muted-foreground">
        {service && <Link to={'/servicos/' + service.slug} className="inline-flex min-h-11 items-center text-interactive hover:underline wrap-anywhere">{service.name}</Link>}
        {comparison && <span>Antes e depois</span>}
      </div>
      <h2 className="portfolio-work-title wrap-anywhere">{work.title}</h2>
      {work.description && <p className={cn('whitespace-pre-line text-body-sm leading-relaxed text-muted-foreground wrap-anywhere', first && 'portfolio-work-description')}>{work.description}</p>}
      {comparison && <p className="text-caption text-muted-foreground">Deslize a divisória para comparar as imagens.</p>}
      <WorkQuote work={work} number={number} />
    </div>
  </article>
}

function PortfolioGallery({ entries, services, number }: {
  entries: PublicPortfolioWork[]; services: PublicService[]; number?: string
}) {
  const [filter, setFilter] = useState('')
  const [lightbox, setLightbox] = useState<{ slides: SlideImage[]; index: number } | null>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const related = services.filter((service) => entries.some((work) => work.serviceId === service.id))
  const selected = related.some((service) => service.id === filter) ? filter : ''
  const visible = selected ? entries.filter((work) => work.serviceId === selected) : entries
  const showFilters = related.length > 1 || related.length === 1 && entries.some((work) => work.serviceId !== related[0]?.id)
  const serviceMap = new Map(related.map((service) => [service.id, service]))

  function open(workId: string, button: HTMLButtonElement) {
    trigger.current = button
    const photos = visible.flatMap((work) => work.photos.map((photo) => ({ work, photo })))
    const slides: SlideImage[] = photos.map(({ work, photo }) => ({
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
    }))
    setLightbox({ slides, index: photos.findIndex(({ work }) => work.id === workId) })
  }

  function close() {
    setLightbox(null)
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
  }

  if (!entries.length) return <EmptyState className="mt-8" title="Nenhum trabalho disponível" description="Os trabalhos publicados pela JDF aparecerão aqui." />
  return <>
    {showFilters && <div role="group" aria-label="Filtrar por serviço" className="portfolio-filters">
      {[{ id: '', name: 'Todos os trabalhos' }, ...related].map(({ id, name }) => <Button key={id} variant="ghost" size="sm"
        aria-pressed={selected === id} className="portfolio-filter" onClick={() => setFilter(id)}>
        {selected === id && <Check aria-hidden="true" className="size-4" />} {name}
      </Button>)}
    </div>}
    <p className="sr-only" role="status">{visible.length} {visible.length === 1 ? 'trabalho' : 'trabalhos'}</p>
    <div className="portfolio-grid">
      {visible.map((work, index) => <WorkTile key={work.id} work={work} service={serviceMap.get(work.serviceId)}
        lead={index === 0 && visible.length % 2 === 1} priority={index === 0} number={number} onOpen={open} />)}
    </div>
    {lightbox && <Suspense fallback={<p role="status" className="text-body-sm text-muted-foreground">Carregando galeria ampliada…</p>}>
      <Lightbox slides={lightbox.slides} index={lightbox.index} onClose={close} publicView />
    </Suspense>}
  </>
}

function PublishedPortfolio({ services, contact, retryMenus }: Pick<PublicLayoutContext, 'services' | 'contact' | 'retryMenus'>) {
  const [state, setState] = useState<PortfolioState>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    let request = 0
    async function load() {
      const current = ++request
      try {
        const entries = await listPublishedPortfolio()
        if (active && current === request) setState({ kind: 'ready', entries })
      } catch {
        if (active && current === request) setState({ kind: 'error' })
      }
    }
    function refresh() {
      if (document.visibilityState === 'visible') {
        setState({ kind: 'loading' })
        void load()
      }
    }
    void load()
    document.addEventListener('visibilitychange', refresh)
    return () => { active = false; document.removeEventListener('visibilitychange', refresh) }
  }, [attempt])

  return <>
    {state.kind === 'loading' && <PortfolioSkeleton />}
    {state.kind === 'error' && <ErrorState className="mt-8" title="Não foi possível carregar os trabalhos" description="Tente novamente em instantes."
      action={<Button onClick={() => { setState({ kind: 'loading' }); setAttempt((value) => value + 1) }}>Tentar novamente</Button>} />}
    {state.kind === 'ready' && <>
      {state.entries.length > 0 && services.kind === 'error' && <p className="mt-4 flex flex-wrap items-center gap-2 text-body-sm text-muted-foreground" role="status">
        Não foi possível identificar os serviços relacionados. <Button variant="outline" size="sm" onClick={retryMenus}>Recarregar serviços</Button>
      </p>}
      <PortfolioGallery entries={state.entries} services={services.kind === 'ready' ? services.entries : []} number={contact.whatsapp?.label} />
    </>}
  </>
}

export function PublicPortfolioPage() {
  const { state, links, services, contact, retry, retryMenus } = useOutletContext<PublicLayoutContext>()
  if (state.kind === 'ready' && !links.some(({ id }) => id === 'portfolio')) return <NotFoundPage neutral />
  return <section className="min-w-0" aria-label="Portfólio da JDF">
    <PortfolioHeader failed={state.kind === 'error'} />
    {state.kind === 'loading' ? <PortfolioSkeleton /> : state.kind === 'error'
      ? <ErrorState className="mt-8" title="Não foi possível carregar as informações" description="Tente novamente em instantes." action={<Button onClick={retry}>Tentar novamente</Button>} />
      : <PublishedPortfolio services={services} contact={contact} retryMenus={retryMenus} />}
  </section>
}
