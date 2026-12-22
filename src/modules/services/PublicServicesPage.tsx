import { lazy, Suspense, useEffect, useRef } from 'react'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { Link, useOutletContext, useParams } from 'react-router'
import { Button } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { EmptyState, ErrorState } from '@/shared/ui/feedback'
import { Skeleton } from '@/shared/ui/skeleton'
import { cn } from '@/shared/lib/utils'
import { WhatsAppIcon } from '@/modules/whatsapp/WhatsAppIcon'
import type { PublicLayoutContext } from '@/modules/institutional/public-navigation'
import { PublicServicePhoto } from './PublicServicePhoto'
import { PublicServiceGallery } from './PublicServiceGallery'
import { serviceMenuEntry } from './public-service-model'
import type { PublicService } from './public-service-model'
import './public-services.css'

const Description = lazy(() => import('./PublicServiceDescription').then(({ PublicServiceDescription }) => ({ default: PublicServiceDescription })))

function Breadcrumb({ current, list = false }: { current: string; list?: boolean }) {
  return <nav aria-label="Caminho de navegação" className="mb-4 sm:mb-6">
    <ol className="flex min-w-0 flex-wrap items-center gap-x-2 text-body-sm text-muted-foreground">
      <li><Link to="/" className="inline-flex min-h-11 items-center rounded-sm hover:text-interactive hover:underline">Início</Link></li>
      <li aria-hidden="true"><ChevronRight className="size-4" /></li>
      {!list && <>
        <li><Link to="/servicos" className="inline-flex min-h-11 items-center rounded-sm hover:text-interactive hover:underline">Serviços</Link></li>
        <li aria-hidden="true"><ChevronRight className="size-4" /></li>
      </>}
      <li aria-current="page" className="min-w-0 font-medium text-foreground wrap-anywhere">{current}</li>
    </ol>
  </nav>
}

function ServiceCard({ service, priority = false }: { service: PublicService; priority?: boolean }) {
  const titleId = `service-title-${service.slug}`
  return <article className="min-w-0">
    <Link to={serviceMenuEntry(service).href} aria-labelledby={titleId} className="service-tile group block min-w-0 rounded-control">
      <div className="service-tile-photo aspect-[16/10] overflow-hidden rounded-control bg-muted">
        <PublicServicePhoto image={service.images[0]} alt={service.images[0]?.alt ?? ''} sizes="(min-width: 1280px) 390px, (min-width: 960px) 32vw, (min-width: 640px) 46vw, 92vw" priority={priority} />
      </div>
      <div className="min-w-0 pt-4">
        <h3 id={titleId} className="text-h4 leading-snug wrap-anywhere">{service.name}</h3>
        {service.summary && <p className="mt-2 line-clamp-3 text-body-sm leading-relaxed text-muted-foreground wrap-anywhere">{service.summary}</p>}
        <span className="mt-4 inline-flex items-center gap-2 text-label font-semibold text-interactive group-hover:underline underline-offset-4">Conhecer serviço <ArrowRight aria-hidden="true" className="service-link-arrow size-4" /></span>
      </div>
    </Link>
  </article>
}

function FeaturedService({ service }: { service: PublicService }) {
  const titleId = `service-title-${service.slug}`
  return <article className="min-w-0">
    <Link to={serviceMenuEntry(service).href} aria-labelledby={titleId} className="service-feature group grid min-w-0 overflow-hidden rounded-panel on-brand">
      <div className="service-feature-photo overflow-hidden bg-muted">
        <PublicServicePhoto image={service.images[0]} alt={service.images[0]?.alt ?? ''} sizes="(min-width: 1280px) 720px, (min-width: 768px) 58vw, 92vw" priority />
      </div>
      <div className="flex min-w-0 flex-col items-start justify-center gap-4 p-6 sm:p-8 lg:p-10">
        <h3 id={titleId} className="text-h2 leading-tight wrap-anywhere">{service.name}</h3>
        {service.summary && <p className="max-w-prose line-clamp-5 text-body leading-relaxed text-brand-muted wrap-anywhere">{service.summary}</p>}
        <span className="mt-1 inline-flex items-center gap-3 font-semibold text-on-brand group-hover:underline underline-offset-4">Conhecer serviço <ArrowRight aria-hidden="true" className="service-link-arrow size-5 text-accent" /></span>
      </div>
    </Link>
  </article>
}

function ServicesList({ entries }: { entries: PublicService[] }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
  const featured = entries.filter((service) => service.featured)
  const remaining = entries.filter((service) => !service.featured)

  return <section className="min-w-0" aria-labelledby="services-title">
    <Breadcrumb current="Serviços" list />
    <header className="service-editorial-header">
      <h1 id="services-title" ref={heading} tabIndex={-1} className="service-editorial-title">Serviços</h1>
      <p className="max-w-2xl text-body-lg leading-relaxed text-muted-foreground">Conheça os serviços da JDF e fale com nossa equipe sobre as necessidades do seu projeto.</p>
    </header>
    {!entries.length && <EmptyState className="mt-8" title="Nenhum serviço disponível" description="Os serviços publicados pela JDF aparecerão aqui." />}
    {featured.length > 0 && <section aria-labelledby="featured-services" className="mt-9 space-y-5 sm:mt-12 sm:space-y-6">
      <h2 id="featured-services" className="text-h3">Serviços em destaque</h2>
      {featured[0] && <FeaturedService service={featured[0]} />}
      {featured.length > 1 && <div className="service-card-grid">{featured.slice(1).map((service) => <ServiceCard key={service.id} service={service} />)}</div>}
    </section>}
    {remaining.length > 0 && <section aria-labelledby="all-services" className="mt-10 space-y-5 sm:mt-14 sm:space-y-7">
      <h2 id="all-services" className="text-h3">{featured.length ? 'Mais serviços' : 'Nossos serviços'}</h2>
      <div className="service-card-grid">{remaining.map((service, index) => <ServiceCard key={service.id} service={service} priority={!featured.length && index === 0} />)}</div>
    </section>}
  </section>
}

function ServiceDetail({ service, contact }: { service: PublicService; contact: PublicLayoutContext['contact'] }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
  return <article aria-labelledby="service-detail-title" className="min-w-0">
    <Breadcrumb current={service.name} />
    <div className="service-detail-grid">
      <header className="service-detail-heading min-w-0">
        <h1 id="service-detail-title" ref={heading} tabIndex={-1} className="service-detail-title wrap-anywhere">{service.name}</h1>
      </header>
      <div className="service-detail-gallery min-w-0">
        <PublicServiceGallery key={service.images.map((photo) => photo.url).join('|')} images={service.images} name={service.name} />
      </div>
      <div className="service-detail-info min-w-0">
        {service.summary && <p className="text-body-lg leading-relaxed text-muted-foreground wrap-anywhere">{service.summary}</p>}
        {contact.whatsapp && <a href={contact.whatsapp.href} target="_blank" rel="noopener noreferrer"
          className={cn(buttonVariants({ size: 'lg' }), 'service-quote-action mt-5 min-h-14 w-fit gap-3')}>
          <WhatsAppIcon className="size-5!" /> Solicitar orçamento <ArrowRight aria-hidden="true" className="hidden sm:block" />
        </a>}
        {service.description && <section aria-labelledby="service-description-title" className="service-description mt-8 border-t border-border pt-6 sm:mt-9 sm:pt-7">
          <h2 id="service-description-title" className="mb-4 text-h3">Sobre o serviço</h2>
          <Suspense fallback={<div role="status" aria-label="Carregando descrição" className="space-y-2"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-3/4" /></div>}>
            <Description value={service.description} />
          </Suspense>
        </section>}
      </div>
    </div>
    <Link to="/servicos" className="mt-10 inline-flex min-h-11 items-center gap-2 rounded-sm font-semibold text-interactive hover:underline underline-offset-4"><ArrowRight aria-hidden="true" className="size-4 rotate-180" /> Ver todos os serviços</Link>
  </article>
}

function ServicesLoading({ detail }: { detail: boolean }) {
  return <div role="status" aria-label={detail ? 'Carregando serviço' : 'Carregando serviços'} className="space-y-6">
    <Skeleton className="h-6 w-44" />
    <Skeleton className="h-12 w-3/5 max-w-md" />
    <div className={detail ? 'grid gap-5 lg:grid-cols-2' : 'service-card-grid'}>
      {Array.from({ length: detail ? 2 : 3 }, (_, index) => <div key={index} className="space-y-3"><Skeleton className="aspect-[16/10] w-full" /><Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-full" /></div>)}
    </div>
  </div>
}

function ServicesUnavailable({ disabled = false, failed = false, retry }: { disabled?: boolean; failed?: boolean; retry?: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const title = failed ? 'Serviços temporariamente indisponíveis' : 'Serviço indisponível'
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [title])
  return <section className="max-w-3xl space-y-5" aria-labelledby="services-status-title">
    {!disabled && <Breadcrumb current={title} />}
    <h1 id="services-status-title" ref={heading} tabIndex={-1} className="text-h1">{title}</h1>
    {failed ? <ErrorState title="Não foi possível carregar as informações" description="Tente novamente em instantes." action={<Button onClick={retry}>Tentar novamente</Button>} />
      : <><p className="text-body-lg text-muted-foreground">{disabled ? 'Esta seção não está disponível no momento.' : 'Confira o endereço ou consulte os serviços disponíveis da JDF.'}</p>
        <Link to={disabled ? '/' : '/servicos'} className={buttonVariants()}>{disabled ? 'Voltar ao início' : 'Ver todos os serviços'}</Link></>}
  </section>
}

export function PublicServicesPage() {
  const { slug } = useParams()
  const { state, links, services, contact, retry, retryMenus } = useOutletContext<PublicLayoutContext>()
  if (state.kind === 'error') return <ServicesUnavailable failed retry={retry} />
  if (state.kind === 'ready' && !links.some(({ id }) => id === 'services')) return <ServicesUnavailable disabled />
  if (state.kind === 'loading') return <ServicesLoading detail={Boolean(slug)} />
  if (services.kind === 'error') return <ServicesUnavailable failed retry={retryMenus} />
  if (services.kind !== 'ready') return <ServicesLoading detail={Boolean(slug)} />
  if (!slug) return <ServicesList entries={services.entries} />
  const service = services.entries.find((entry) => entry.slug === slug)
  return service ? <ServiceDetail key={service.slug} service={service} contact={contact} /> : <ServicesUnavailable />
}
