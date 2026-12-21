import { lazy, Suspense, useEffect, useRef } from 'react'
import { useNavigationType, useOutletContext } from 'react-router'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { BusinessContact } from '@/modules/company-settings/BusinessContact'
import type { PublicLayoutContext } from './public-navigation'

const PublicBanners = lazy(() => import('@/modules/banners/PublicBanners').then(({ PublicBanners }) => ({ default: PublicBanners })))

export function HomePage() {
  const heading = useRef<HTMLHeadingElement>(null)
  const navigationType = useNavigationType()
  const { state } = useOutletContext<PublicLayoutContext>()
  const settings = state.kind === 'ready' ? state.settings : state.kind === 'loading' ? undefined : null
  const name = settings?.name?.trim()

  useEffect(() => {
    if (navigationType !== 'POP') {
      heading.current?.focus()
    }
  }, [navigationType])

  return (
    <section aria-labelledby="home-title" className="max-w-3xl">
      <h1
        id="home-title"
        ref={heading}
        tabIndex={-1}
        className="max-w-full focus:outline-none"
      >
        <BrandLogo variant="orange" surface="institutional" size="hero" decorative={Boolean(name)} />
        {name && <span className="mt-5 block text-h2 wrap-anywhere">{name}</span>}
      </h1>
      <p className="mt-6 text-body-lg text-brand-muted">Crescendo junto com você!</p>
      {settings?.description && <p className="mt-4 max-w-prose whitespace-pre-line text-brand-muted wrap-anywhere">{settings.description}</p>}
      {settings !== undefined && settings?.sections?.banners !== false && <div className="mt-6">
        <Suspense fallback={null}><PublicBanners /></Suspense>
      </div>}
      {settings?.catalogEnabled === true && (
        <section aria-labelledby="public-catalog" className="mt-7 grid gap-2 border-t border-brand-line pt-5">
          <h2 id="public-catalog" className="text-h4">Catálogo</h2>
          <p className="text-body-sm text-brand-muted">Produtos e disponibilidade sob consulta.</p>
        </section>
      )}
      {settings && (
        <div className="mt-5 empty:m-0 text-brand-muted">
          <BusinessContact settings={settings} />
        </div>
      )}
    </section>
  )
}
