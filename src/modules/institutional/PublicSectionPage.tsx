import { publicLazy } from '@/app/public-lazy'
import { Suspense, useEffect, useRef } from 'react'
import { useOutletContext } from 'react-router'
import { NotFoundPage } from '@/app/NotFoundPage'
import { Button } from '@/shared/ui/button'
import { ErrorState, LoadingState } from '@/shared/ui/feedback'
import { PublicContactContent } from './PublicContactContent'
import type { PublicLayoutContext, PublicRoute } from './public-navigation'
import './public-company.css'

const PublicAboutContent = publicLazy(async () => (await import('./PublicAboutContent')).PublicAboutContent)

export function PublicSectionPage({ route }: { route: PublicRoute }) {
  const { state, links, contact, services, retry } = useOutletContext<PublicLayoutContext>()
  const heading = useRef<HTMLHeadingElement>(null)
  const available = links.some(({ id }) => id === route.id)
  const loading = state.kind === 'loading'
  const failed = state.kind === 'error'
  const settings = state.kind === 'ready' ? state.settings : null

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [route.id, available])

  if (!available && state.kind === 'ready') return <NotFoundPage neutral />

  const institutional = route.id === 'about' || route.id === 'contact'
  return <section aria-labelledby="public-section-title" className={institutional ? 'public-company-page' : 'max-w-3xl'}>
    <h1 id="public-section-title" ref={heading} tabIndex={-1} className={route.id === 'about' && !failed ? 'about-page-title' : 'w-fit text-h1'}>{failed ? 'Seção temporariamente indisponível' : route.title}</h1>
    {loading ? <LoadingState title="Carregando informações…" className="mt-6" />
      : failed ? <ErrorState title="Não foi possível carregar as informações." action={<Button onClick={retry}>Tentar novamente</Button>} className="mt-6" />
      : route.id === 'about' ? <Suspense fallback={<LoadingState title="Carregando apresentação…" className="mt-6" />}><PublicAboutContent settings={settings} links={links} contact={contact} services={services} /></Suspense>
      : route.id === 'contact' ? <PublicContactContent contact={contact} />
      : <p className="mt-4 text-body-lg text-muted-foreground">Conteúdo em preparação.</p>}
  </section>
}
