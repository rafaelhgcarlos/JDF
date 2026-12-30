import { useInitialContent } from '@/app/public-content'
import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Images, MessageCircle, Printer, Wrench } from 'lucide-react'
import { Link } from 'react-router'
import { visibleBanners } from '@/modules/banners/banner-model'
import type { PublicBanner } from '@/modules/banners/banner-model'
import { useBannerClock } from '@/modules/banners/use-banner-clock'
import { validPublicImage } from '@/shared/images/public-image'
import type { PublicPortfolioWork } from '@/modules/portfolio/public-portfolio-store'
import type { PublicServicesState } from '@/modules/services/public-service-model'
import type { SettingsValues } from '@/modules/company-settings/settings-model'
import { Button } from '@/shared/ui/button'
import { LoadingState } from '@/shared/ui/feedback'
import { emptyInstitutional, institutionalSlides } from './institutional-model'
import type { InstitutionalContent, InstitutionalResources } from './institutional-model'
import { InstitutionalSection } from './InstitutionalSection'
import { InstitutionalPresentation } from './InstitutionalPresentation'
import type { PublicContact, PublicRoute } from './public-navigation'
import './institutional-presentation.css'

const calls = [
  { id: 'services', title: 'Conheça nossos serviços', icon: Wrench },
  { id: 'portfolio', title: 'Explore o portfólio', icon: Images },
  { id: 'contact', title: 'Fale com a JDF', icon: MessageCircle },
] as const

export function useInstitutionalAssets(settings: SettingsValues | null, content: InstitutionalContent | null) {
  const initial = useInitialContent()
  const [banners, setBanners] = useState<PublicBanner[]>(initial?.banners ?? [])
  const [projects, setProjects] = useState<PublicPortfolioWork[]>(initial?.portfolio?.entries ?? [])
  const now = useBannerClock(banners)
  const showBanners = content?.sections.cover.visible === true && !content.sections.cover.image && settings?.sections?.banners !== false
  const showProjects = content?.sections.projects.visible === true && settings?.sections?.portfolio !== false
  useEffect(() => {
    if (import.meta.env.SSR) return
    let active = true
    let request = 0
    async function load() {
      const current = ++request
      await Promise.all([
        showBanners && import('@/modules/banners/banner-store').then(({ listPublishedBanners }) => listPublishedBanners()).then(
          (entries) => { if (active && current === request) setBanners(entries) },
          () => { if (active && current === request) setBanners([]) },
        ),
        showProjects && import('@/modules/portfolio/public-portfolio-store').then(({ listRecentPortfolio }) => listRecentPortfolio()).then(
          (entries) => { if (active && current === request) setProjects(entries) },
          () => { if (active && current === request) setProjects([]) },
        ),
      ])
    }
    function refresh() { if (document.visibilityState === 'visible') void load() }
    if (!initial) void load()
    document.addEventListener('visibilitychange', refresh)
    return () => { active = false; document.removeEventListener('visibilitychange', refresh) }
  }, [showBanners, showProjects, initial])
  const coverImage = showBanners ? visibleBanners(banners, now).find((banner) => banner.background === 'institutional' && validPublicImage(banner.image))?.image : undefined
  return { coverImage, projects: showProjects ? projects : [] }
}

export function InstitutionalPublication({ content, resources, preview = false }: { content: InstitutionalContent; resources: InstitutionalResources; preview?: boolean }) {
  const publication = useRef<HTMLDivElement>(null)
  const [printing, setPrinting] = useState(false)
  const slides = institutionalSlides(content, resources)
  const available = calls.flatMap((call) => {
    const route = resources.links.find(({ id }) => id === call.id)
    return route ? [{ ...call, path: route.path }] : []
  })
  async function print() {
    setPrinting(true)
    const images = [...(publication.current?.querySelectorAll('img') ?? [])]
    images.forEach((image) => { image.loading = 'eager' })
    let timer: number | undefined
    try {
      await Promise.race([
        Promise.allSettled(images.map((image) => image.decode?.())),
        new Promise<void>((resolve) => { timer = window.setTimeout(resolve, 3000) }),
      ])
      window.print()
    } finally { window.clearTimeout(timer); setPrinting(false) }
  }
  return <div ref={publication} className="institutional-publication" data-preview={preview}>
    {slides.length > 0 && <div className="institutional-toolbar">
      <InstitutionalPresentation slides={slides} />
      {!preview && <Button variant="outline" size="lg" loading={printing} onClick={() => void print()}><Printer aria-hidden="true" /> Imprimir / PDF</Button>}
    </div>}
    {slides.length ? <>
      {slides.length > 1 && <nav className="institutional-index" aria-label="Seções da apresentação">{slides.map((slide) => <a key={slide.id} href={'#institucional-' + slide.id}>{slide.id === 'cover' ? 'Abertura' : slide.heading}</a>)}</nav>}
      <div className="institutional-sections">{slides.map((slide) => <div key={slide.id} id={'institucional-' + slide.id} className="institutional-section-anchor"><InstitutionalSection slide={slide} /></div>)}</div>
    </> : <p className="py-8 text-muted-foreground">As informações institucionais estão em preparação.</p>}
    {!preview && available.length > 0 && <nav className="about-calls institutional-calls" aria-label="Explore a JDF">
      {available.map(({ path, title, icon: Icon }) => <Link key={path} to={path} className="about-call">
        <Icon aria-hidden="true" className="about-call-icon" /><span>{title}</span><ArrowUpRight aria-hidden="true" className="about-call-arrow" />
      </Link>)}
    </nav>}
  </div>
}

export function PublicAboutContent({ settings, links, contact, services }: { settings: SettingsValues | null; links: PublicRoute[]; contact: PublicContact; services: PublicServicesState }) {
  const initial = useInitialContent()?.institutional
  const [content, setContent] = useState<InstitutionalContent | null>(initial ?? null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (import.meta.env.SSR) return
    let active = true
    let request = 0
    async function load() {
      const current = ++request
      try {
        const { readInstitutional } = await import('./institutional-store')
        const result = await readInstitutional()
        if (active && current === request) { setContent(result?.content ?? emptyInstitutional()); setFailed(false) }
      } catch { if (active && current === request) { setFailed(true); setContent((previous) => previous ?? emptyInstitutional()) } }
    }
    function refresh() { if (document.visibilityState === 'visible') void load() }
    if (!initial || attempt) void load()
    document.addEventListener('visibilitychange', refresh)
    return () => { active = false; document.removeEventListener('visibilitychange', refresh) }
  }, [attempt, initial])
  const assets = useInstitutionalAssets(settings, content)
  if (!content) return <LoadingState title="Carregando apresentação institucional…" className="mt-6" />
  return <>
    {failed && <div className="institutional-notice"><p role="status">A apresentação completa está temporariamente indisponível.</p><Button variant="ghost" onClick={() => setAttempt((value) => value + 1)}>Atualizar apresentação</Button></div>}
    <InstitutionalPublication content={content} resources={{ settings, links, contact, services: services.kind === 'ready' ? services.entries : [], ...assets }} />
  </>
}
