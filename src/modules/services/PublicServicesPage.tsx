import { publicLazy } from '@/app/public-lazy'
import { browserOrigin } from '@/app/public-content'
import { Suspense, useEffect, useRef } from 'react'
import { ArrowRight, ChevronRight } from 'lucide-react'
import { Link, useOutletContext, useParams } from 'react-router'
import { Button } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { EmptyState, ErrorState } from '@/shared/ui/feedback'
import { Skeleton } from '@/shared/ui/skeleton'
import { cn } from '@/shared/lib/utils'
import { WhatsAppIcon } from '@/modules/whatsapp/WhatsAppIcon'
import type { PublicLayoutContext } from '@/modules/institutional/public-navigation'
import { PublicServiceGallery } from './PublicServiceGallery'
import { ServiceCardGrid } from './ServiceCardGrid'
import { ServiceShare } from './ServiceShare'
import { serviceMenuEntry } from './public-service-model'
import type { PublicService } from './public-service-model'
import './public-services.css'

const Description = publicLazy(async () => (await import('./PublicServiceDescription')).PublicServiceDescription)
const FeaturedServicesCarousel = publicLazy(async () => (await import('./FeaturedServicesCarousel')).FeaturedServicesCarousel)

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

function ServicesList({ entries, contact }: { entries: PublicService[]; contact: PublicLayoutContext['contact'] }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
  const featured = entries.filter((service) => service.featured)

  return <section className="min-w-0" aria-labelledby="services-title">
    <Breadcrumb current="Serviços" list />
    <header className="service-editorial-header">
      <h1 id="services-title" ref={heading} tabIndex={-1} className="service-editorial-title">Serviços</h1>
      <p className="max-w-2xl text-body-lg leading-relaxed text-muted-foreground">Conheça os serviços da JDF e fale com nossa equipe sobre as necessidades do seu projeto.</p>
    </header>
    {!entries.length && <EmptyState className="mt-8" title="Nenhum serviço disponível" description="Os serviços publicados pela JDF aparecerão aqui." />}
    {featured.length > 0 && <section aria-labelledby="featured-services" className="service-list-section">
      <h2 id="featured-services" className="text-h3">Serviços em destaque</h2>
      <Suspense fallback={<div role="status" aria-label="Carregando destaques"><Skeleton className="h-[26rem] w-full" /></div>}>
        <FeaturedServicesCarousel services={featured} number={contact.whatsapp?.label} />
      </Suspense>
    </section>}
    {entries.length > 0 && <section aria-labelledby="all-services" className="service-list-section">
      <h2 id="all-services" className="text-h3">Todos os serviços</h2>
      <ServiceCardGrid services={entries} eagerFirst={!featured.length} />
    </section>}
  </section>
}

function ServiceDetail({ service, contact, related }: { service: PublicService; contact: PublicLayoutContext['contact']; related: PublicService[] }) {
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
        <div className="service-detail-actions mt-5 flex flex-wrap items-center gap-3">
          {contact.whatsapp && <a href={contact.whatsapp.href} target="_blank" rel="noopener noreferrer"
            className={cn(buttonVariants({ size: 'lg' }), 'service-quote-action min-h-14 w-fit gap-3')}>
            <WhatsAppIcon className="size-5!" /> Solicitar orçamento <ArrowRight aria-hidden="true" className="hidden sm:block" />
          </a>}
          <ServiceShare name={service.name} url={new URL(serviceMenuEntry(service).href, browserOrigin).href} />
        </div>
        {service.description && <section aria-labelledby="service-description-title" className="service-description mt-8 border-t border-border pt-6 sm:mt-9 sm:pt-7">
          <h2 id="service-description-title" className="mb-4 text-h3">Sobre o serviço</h2>
          <Suspense fallback={<div role="status" aria-label="Carregando descrição" className="space-y-2"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-3/4" /></div>}>
            <Description value={service.description} />
          </Suspense>
        </section>}
      </div>
    </div>
    {related.length ? <section aria-labelledby="related-services" className="service-related-section">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id="related-services" className="text-h3">Outros serviços</h2>
        <Link to="/servicos" className="inline-flex min-h-11 items-center gap-2 rounded-sm font-semibold text-interactive hover:underline underline-offset-4">Ver todos os serviços <ArrowRight aria-hidden="true" className="size-4" /></Link>
      </div>
      <ServiceCardGrid services={related} />
    </section> : <Link to="/servicos" className="mt-10 inline-flex min-h-11 items-center gap-2 rounded-sm font-semibold text-interactive hover:underline underline-offset-4"><ArrowRight aria-hidden="true" className="size-4 rotate-180" /> Ver todos os serviços</Link>}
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
  if (!slug) return <ServicesList entries={services.entries} contact={contact} />
  const service = services.entries.find((entry) => entry.slug === slug)
  return service ? <ServiceDetail key={service.slug} service={service} contact={contact} related={services.entries.filter((entry) => entry.slug !== service.slug)} /> : <ServicesUnavailable />
}
