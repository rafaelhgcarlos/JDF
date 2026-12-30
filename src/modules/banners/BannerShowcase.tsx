import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties } from 'react'
import useEmblaCarousel from 'embla-carousel-react'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { IconButton } from '@/shared/ui/button'
import { BannerVisual } from './BannerVisual'
import { bannerContent, institutionalBanner, visibleBanners } from './banner-model'
import type { PublicBanner, BannerContent } from './banner-model'
import { useBannerClock } from './use-banner-clock'
import './banner-showcase.css'

type ShowcaseSlide = { id: string; content: BannerContent }
const bannerInterval = 6500

function BannerCarousel({ slides }: { slides: ShowcaseSlide[] }) {
  const [viewport, api] = useEmblaCarousel({ align: 'start', loop: true, watchFocus: false, duration: 32,
    breakpoints: { '(prefers-reduced-motion: reduce)': { duration: 0 } } })
  const reducedMotion = useReducedMotion()
  const [playback, setPlayback] = useState<'default' | 'paused' | 'playing'>('default')
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [inViewport, setInViewport] = useState(true)
  const [documentVisible, setDocumentVisible] = useState(() => typeof document === "undefined" || document.visibilityState === 'visible')
  const region = useRef<HTMLDivElement>(null)
  const indicators = useRef<HTMLDivElement>(null)
  const subscribe = useCallback((notify: () => void) => {
    if (!api) return () => {}
    api.on('select', notify).on('reInit', notify)
    return () => { api.off('select', notify).off('reInit', notify) }
  }, [api])
  const snapshot = useCallback(() => api?.selectedScrollSnap() ?? 0, [api])
  const selected = Math.min(useSyncExternalStore(subscribe, snapshot, () => 0), slides.length - 1)
  const automatic = playback === 'playing' || playback === 'default' && !reducedMotion
  const running = automatic && !hovered && !focused && inViewport && documentVisible

  useEffect(() => {
    function visibility() { setDocumentVisible(document.visibilityState === 'visible') }
    document.addEventListener('visibilitychange', visibility)
    const observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(([entry]) => setInViewport(Boolean(entry?.isIntersecting)), { threshold: 0.1 }) : null
    if (region.current) observer?.observe(region.current)
    return () => { document.removeEventListener('visibilitychange', visibility); observer?.disconnect() }
  }, [])

  useEffect(() => {
    if (!running || !api) return
    const timer = window.setTimeout(() => api.scrollTo((selected + 1) % slides.length, Boolean(reducedMotion)), bannerInterval)
    return () => window.clearTimeout(timer)
  }, [api, running, selected, slides.length, reducedMotion])

  useEffect(() => {
    const rail = indicators.current
    const active = rail?.querySelector<HTMLButtonElement>('[aria-current="true"]')
    if (!rail || !active || rail.scrollWidth <= rail.clientWidth) return
    const bounds = rail.getBoundingClientRect()
    const button = active.getBoundingClientRect()
    if (button.right > bounds.right) rail.scrollLeft += button.right - bounds.right
    else if (button.left < bounds.left) rail.scrollLeft += button.left - bounds.left
  }, [selected])

  function goTo(index: number) {
    setPlayback('paused')
    api?.scrollTo((index + slides.length) % slides.length, Boolean(reducedMotion))
  }

  return <div ref={region} role="group" aria-roledescription="carrossel" aria-label="Destaques da página inicial"
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
    <div ref={viewport} className="banner-showcase-frame overflow-hidden" onPointerDown={() => setPlayback('paused')}>
      <div className="banner-showcase-track">
        {slides.map(({ id, content }, index) => <div key={id} role="group" aria-roledescription="banner"
          aria-label={`${index + 1} de ${slides.length}`} aria-hidden={index !== selected} inert={index !== selected} className="banner-showcase-slide">
          <BannerVisual banner={content} priority={index === 0} />
        </div>)}
      </div>
    </div>
    <div className="banner-showcase-controls" role="group" aria-label="Navegação dos banners" onKeyDown={(event) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        goTo(selected + (event.key === 'ArrowLeft' ? -1 : 1))
      }
    }}>
      <div ref={indicators} className="banner-showcase-indicators" role="group" aria-label="Selecionar banner"
        style={{ '--banner-interval': `${bannerInterval}ms` } as CSSProperties}>
        {slides.map(({ id, content }, index) => <button key={id} type="button" className="banner-showcase-indicator"
          aria-label={`Mostrar banner ${index + 1}: ${content.title}`} aria-current={selected === index ? 'true' : undefined}
          data-progress={selected === index && running && api ? 'running' : undefined} onClick={() => goTo(index)}>
          <span className="banner-indicator-track" aria-hidden="true"><span className="banner-indicator-fill" /></span>
        </button>)}
      </div>
      <span role="status" aria-live={running ? 'off' : 'polite'} className="sr-only">Banner {selected + 1} de {slides.length}</span>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <IconButton label={automatic ? 'Pausar banners' : 'Reproduzir banners'} title={automatic ? 'Pausar banners' : 'Reproduzir banners'}
          className="banner-showcase-control" onClick={() => setPlayback(automatic ? 'paused' : 'playing')}>
          {automatic ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        </IconButton>
        <IconButton label="Banner anterior" className="banner-showcase-control" onClick={() => goTo(selected - 1)}><ChevronLeft aria-hidden="true" /></IconButton>
        <IconButton label="Próximo banner" className="banner-showcase-control" onClick={() => goTo(selected + 1)}><ChevronRight aria-hidden="true" /></IconButton>
      </div>
    </div>
  </div>
}

export function BannerShowcase({ banners, enabled, fallback = institutionalBanner, allowDestination }: {
  banners: PublicBanner[]; enabled: boolean; fallback?: BannerContent; allowDestination?: (destination: string) => boolean
}) {
  const now = useBannerClock(banners)
  if (!enabled) return null
  const visible = visibleBanners(banners, now).filter((banner) => banner.title.trim())
  const slides = visible.map((banner) => {
    const content = bannerContent(banner)
    return { id: banner.id, content: allowDestination && !allowDestination(content.destination) ? { ...content, destination: '' } : content }
  })
  return <section aria-label="Banners da página inicial" className="banner-showcase on-brand">
    {slides.length > 1 ? <BannerCarousel key={JSON.stringify(slides.map(({ id }) => id))} slides={slides} />
      : <div className="banner-showcase-frame"><BannerVisual banner={slides[0]?.content ?? fallback} priority /></div>}
  </section>
}
