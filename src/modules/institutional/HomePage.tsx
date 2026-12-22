import { lazy, Suspense, useEffect, useRef } from 'react'
import { useNavigationType, useOutletContext } from 'react-router'
import { Skeleton } from '@/shared/ui/skeleton'
import type { PublicLayoutContext } from './public-navigation'

const PublicBanners = lazy(() => import('@/modules/banners/PublicBanners').then(({ PublicBanners }) => ({ default: PublicBanners })))

export function HomePage() {
  const heading = useRef<HTMLHeadingElement>(null)
  const navigationType = useNavigationType()
  const { state } = useOutletContext<PublicLayoutContext>()
  const settings = state.kind === 'ready' ? state.settings : state.kind === 'loading' ? undefined : null
  const name = settings?.name?.trim() || 'JDF Materiais e Serviços Elétricos'
  const showBanners = settings?.sections?.banners !== false
  const loadingBanner = <div role="status" aria-label="Carregando banners"><Skeleton className="aspect-[4/5] w-full sm:aspect-[5/2]" /></div>

  useEffect(() => {
    if (navigationType !== 'POP') {
      heading.current?.focus()
    }
  }, [navigationType])

  return (
    <section aria-labelledby="home-title" className="w-full">
      <h1
        id="home-title"
        ref={heading}
        tabIndex={-1}
        className={showBanners ? 'sr-only' : 'text-h1 wrap-anywhere focus:outline-none'}
      >
        {name}
      </h1>
      {showBanners ? settings === undefined ? loadingBanner : <Suspense fallback={loadingBanner}><PublicBanners /></Suspense>
        : settings?.description && <p className="mt-4 max-w-prose whitespace-pre-line text-muted-foreground wrap-anywhere">{settings.description}</p>}
    </section>
  )
}
