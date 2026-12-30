import { useInitialContent } from '@/app/public-content'
import { useEffect, useState } from 'react'
import { Button } from '@/shared/ui/button'
import { BannerShowcase } from './BannerShowcase'
import { BannerSkeleton } from './BannerVisual'
import type { PublicBanner, BannerContent } from './banner-model'

export function PublicBanners({ fallback, allowDestination }: {
  fallback?: BannerContent; allowDestination?: (destination: string) => boolean
}) {
  const initial = useInitialContent()?.banners
  const [banners, setBanners] = useState<PublicBanner[] | null>(initial ?? null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (import.meta.env.SSR) return
    let mounted = true
    let request = 0
    function load() {
      const current = ++request
      void import('./banner-store').then(({ listPublishedBanners }) => listPublishedBanners()).then((data) => {
        if (mounted && current === request) { setBanners(data); setFailed(false) }
      }, () => {
        if (mounted && current === request) { setBanners([]); setFailed(true) }
      })
    }
    function refresh() { if (document.visibilityState === 'visible') load() }
    if (!initial || attempt) load()
    document.addEventListener('visibilitychange', refresh)
    return () => { mounted = false; document.removeEventListener('visibilitychange', refresh) }
  }, [attempt, initial])
  if (!banners) return <BannerSkeleton />
  return <>
    <BannerShowcase banners={banners} enabled fallback={fallback} allowDestination={allowDestination} />
    {failed && <div className="flex flex-wrap items-center justify-center gap-1 bg-surface px-4 py-1 text-center text-body-sm text-muted-foreground">
      <p role="status">Destaques temporariamente indisponíveis.</p>
      <Button variant="ghost" size="sm" onClick={() => { setBanners(null); setFailed(false); setAttempt((value) => value + 1) }}>Atualizar destaques</Button>
    </div>}
  </>
}
