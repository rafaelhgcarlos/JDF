import { useEffect, useState } from 'react'
import { Button } from '@/shared/ui/button'
import { BannerShowcase } from './BannerShowcase'
import { BannerSkeleton } from './BannerVisual'
import type { Banner, BannerContent } from './banner-model'
import { listPublishedBanners } from './banner-store'

export function PublicBanners({ fallback, allowDestination }: {
  fallback?: BannerContent; allowDestination?: (destination: string) => boolean
}) {
  const [banners, setBanners] = useState<Banner[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let mounted = true
    let request = 0
    function load() {
      const current = ++request
      void listPublishedBanners().then((data) => {
        if (mounted && current === request) { setBanners(data); setFailed(false) }
      }, () => {
        if (mounted && current === request) { setBanners([]); setFailed(true) }
      })
    }
    function refresh() { if (document.visibilityState === 'visible') load() }
    load()
    document.addEventListener('visibilitychange', refresh)
    return () => { mounted = false; document.removeEventListener('visibilitychange', refresh) }
  }, [attempt])
  if (!banners) return <BannerSkeleton />
  return <>
    <BannerShowcase banners={banners} enabled fallback={fallback} allowDestination={allowDestination} />
    {failed && <div className="flex flex-wrap items-center justify-center gap-1 bg-surface px-4 py-1 text-center text-body-sm text-muted-foreground">
      <p role="status">Destaques temporariamente indisponíveis.</p>
      <Button variant="ghost" size="sm" onClick={() => { setBanners(null); setFailed(false); setAttempt((value) => value + 1) }}>Atualizar destaques</Button>
    </div>}
  </>
}
