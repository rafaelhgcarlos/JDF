import { useState } from 'react'
import { BannerCarouselControls, BannerVisual } from './BannerVisual'
import { bannerContent, visibleBanners } from './banner-model'
import type { Banner } from './banner-model'
import { useBannerClock } from './use-banner-clock'

const institutional = bannerContent({ title: 'Materiais e serviços elétricos' })

export function BannerShowcase({ banners, enabled }: { banners: Banner[]; enabled: boolean }) {
  const now = useBannerClock(banners)
  const visible = visibleBanners(banners, now)
  const [selected, setSelected] = useState<string | null>(null)
  const index = Math.max(0, visible.findIndex((banner) => banner.id === selected))
  const current = visible[index]
  if (!enabled) return null
  return <section aria-label="Banners da página inicial">
    <div className="overflow-hidden rounded-panel">
      <BannerVisual banner={current ? bannerContent(current) : institutional} />
    </div>
    <BannerCarouselControls count={visible.length} index={index} onChange={(next) => setSelected(visible[next]?.id ?? null)} />
  </section>
}
