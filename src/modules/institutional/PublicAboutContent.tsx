import { useEffect, useState } from 'react'
import { ArrowUpRight, Images, MessageCircle, Wrench } from 'lucide-react'
import { Link } from 'react-router'
import lightning from '@/assets/brand/jdf-lightning-isolated.webp'
import { visibleBanners } from '@/modules/banners/banner-model'
import type { Banner } from '@/modules/banners/banner-model'
import { useBannerClock } from '@/modules/banners/use-banner-clock'
import { validPublicImage } from '@/shared/images/public-image'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { ResponsivePhoto } from '@/shared/ui/responsive-photo'
import type { PublicImage } from '@/types/firebase'
import type { SettingsValues } from '@/modules/company-settings/settings-model'
import type { PublicRoute } from './public-navigation'

function BrandArtwork() {
  return <div className="about-brand-art on-brand">
    <img src={lightning} width={188} height={443} alt="" className="about-brand-lightning" />
    <BrandLogo variant="orange" surface="institutional" size="hero" decorative className="about-brand-logo" />
  </div>
}

function InstitutionalPhoto({ image }: { image: PublicImage }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <BrandArtwork />
  return <div className="about-photo">
    <ResponsivePhoto image={image} alt={image.alt} sizes="(min-width: 1024px) 52vw, 92vw" priority onUnavailable={() => setFailed(true)} />
  </div>
}

function PublishedArtwork() {
  const [banners, setBanners] = useState<Banner[]>([])
  const now = useBannerClock(banners)
  useEffect(() => {
    let active = true
    let request = 0
    async function load() {
      const current = ++request
      try {
        const { listPublishedBanners } = await import('@/modules/banners/banner-store')
        const entries = await listPublishedBanners()
        if (active && current === request) setBanners(entries)
      } catch { if (active && current === request) setBanners([]) }
    }
    function refresh() { if (document.visibilityState === 'visible') void load() }
    void load()
    document.addEventListener('visibilitychange', refresh)
    return () => { active = false; document.removeEventListener('visibilitychange', refresh) }
  }, [])
  const photo = visibleBanners(banners, now).find((banner) => banner.background === 'institutional' && validPublicImage(banner.image))?.image
  return photo ? <InstitutionalPhoto key={photo.url} image={photo} /> : <BrandArtwork />
}

const calls = [
  { id: 'services', title: 'Conheça nossos serviços', icon: Wrench },
  { id: 'portfolio', title: 'Explore o portfólio', icon: Images },
  { id: 'contact', title: 'Fale com a JDF', icon: MessageCircle },
] as const

export function PublicAboutContent({ settings, links }: { settings: SettingsValues | null; links: PublicRoute[] }) {
  const available = calls.flatMap((call) => {
    const route = links.find(({ id }) => id === call.id)
    return route ? [{ ...call, path: route.path }] : []
  })
  const name = settings?.name?.trim() || 'JDF Materiais e Serviços Elétricos'
  const description = settings?.description?.trim()

  return <>
    <div className="about-composition">
      <div className="about-copy">
        <p className="about-slogan">Crescendo junto<br className="hidden sm:block" /> com você<span>!</span></p>
        <div className="about-description">
          <h2>{name}</h2>
          {description && <p className="whitespace-pre-line wrap-anywhere">{description}</p>}
        </div>
      </div>
      <div className="about-artwork">
        {settings?.sections?.banners !== false ? <PublishedArtwork /> : <BrandArtwork />}
      </div>
    </div>
    {available.length > 0 && <nav className="about-calls" aria-label="Explore a JDF">
      {available.map(({ path, title, icon: Icon }) => <Link key={path} to={path} className="about-call">
        <Icon aria-hidden="true" className="about-call-icon" />
        <span>{title}</span><ArrowUpRight aria-hidden="true" className="about-call-arrow" />
      </Link>)}
    </nav>}
  </>
}
