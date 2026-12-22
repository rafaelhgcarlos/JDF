import { useEffect, useRef } from 'react'
import { useOutletContext } from 'react-router'
import { NotFoundPage } from '@/app/NotFoundPage'
import { BusinessContact } from '@/modules/company-settings/BusinessContact'
import { Button } from '@/shared/ui/button'
import type { PublicLayoutContext, PublicRoute } from './public-navigation'

export function PublicSectionPage({ route }: { route: PublicRoute }) {
  const { state, links, contact, retry } = useOutletContext<PublicLayoutContext>()
  const heading = useRef<HTMLHeadingElement>(null)
  const available = links.some(({ id }) => id === route.id)
  const loading = !available && state.kind === 'loading'
  const failed = !available && state.kind === 'error'
  const settings = state.kind === 'ready' ? state.settings : null

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [route.id, available])

  if (!available && state.kind === 'ready') return <NotFoundPage neutral />

  return <section aria-labelledby="public-section-title" className="max-w-3xl">
    <h1 id="public-section-title" ref={heading} tabIndex={-1} className="text-h1">{failed ? 'Seção temporariamente indisponível' : route.title}</h1>
    {loading ? <p role="status" className="mt-4 text-body-lg text-muted-foreground">Carregando seção…</p>
      : failed ? <div className="mt-4 space-y-4"><p role="alert" className="text-body-lg text-muted-foreground">Não foi possível carregar as informações. Tente novamente.</p><Button onClick={retry}>Tentar novamente</Button></div>
      : route.id === 'about' ? <p className="mt-4 max-w-prose whitespace-pre-line text-body-lg text-muted-foreground wrap-anywhere">{settings?.description?.trim() || 'JDF Materiais e Serviços Elétricos'}</p>
      : route.id === 'contact' ? <div id="localizacao" className="mt-5 text-muted-foreground">
        {settings && Object.values(contact).some(Boolean) ? <BusinessContact settings={settings} /> : <p>Os canais de atendimento ainda não estão disponíveis.</p>}
      </div>
      : <p className="mt-4 text-body-lg text-muted-foreground">Conteúdo em preparação.</p>}
  </section>
}
