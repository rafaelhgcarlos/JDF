import { useEffect, useState } from 'react'
import { Skeleton } from '@/shared/ui/skeleton'
import { BannerShowcase } from './BannerShowcase'
import type { Banner } from './banner-model'
import { listPublishedBanners } from './banner-store'

export function PublicBanners() {
  const [banners, setBanners] = useState<Banner[] | null>(null)
  useEffect(() => {
    let mounted = true
    void listPublishedBanners().then((data) => { if (mounted) setBanners(data) }, () => { if (mounted) setBanners([]) })
    return () => { mounted = false }
  }, [])
  if (!banners) return <div role="status" aria-label="Carregando banners"><Skeleton className="aspect-[4/5] w-full sm:aspect-[5/2]" /></div>
  return <BannerShowcase banners={banners} enabled />
}
