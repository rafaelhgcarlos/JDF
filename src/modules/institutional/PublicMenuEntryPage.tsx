import { useInitialContent } from '@/app/public-content'
import { useEffect, useRef, useState } from 'react'
import { useOutletContext, useParams } from 'react-router'
import { NotFoundPage } from '@/app/NotFoundPage'
import { Button } from '@/shared/ui/button'
import type { MenuEntry, MenuKind, PublicLayoutContext } from './public-navigation'

type EntryState = { kind: 'loading' | 'error' } | { kind: 'ready'; entry: MenuEntry | null }

function MenuEntryContent({ kind, slug }: { kind: MenuKind; slug: string }) {
  const { setQuoteEntry } = useOutletContext<PublicLayoutContext>()
  const initial = useInitialContent()
  const [state, setState] = useState<EntryState>(initial
    ? { kind: 'ready', entry: initial.products.find((item) => item.slug === slug) ?? null }
    : { kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (import.meta.env.SSR) return
    if (initial && !attempt) return
    let active = true
    void import('./public-menu-store').then(({ findMenuEntry }) => findMenuEntry(kind, slug)).then(
      (entry) => {
        if (active) {
          setState({ kind: 'ready', entry })
          setQuoteEntry(entry)
        }
      },
      () => { if (active) setState({ kind: 'error' }) },
    )
    return () => { active = false; setQuoteEntry(null) }
  }, [kind, slug, attempt, setQuoteEntry, initial])
  useEffect(() => { if (state.kind === 'ready') heading.current?.focus({ preventScroll: true }) }, [state])
  if (state.kind === 'ready' && !state.entry) return <NotFoundPage neutral />
  return <section className="max-w-3xl">
    {state.kind === 'ready' ? <><h1 ref={heading} tabIndex={-1} className="text-h1 wrap-anywhere">{state.entry?.label}</h1><p className="mt-4 text-body-lg text-muted-foreground">Conteúdo em preparação.</p></>
      : state.kind === 'error' ? <><h1 tabIndex={-1} className="text-h1">Seção temporariamente indisponível</h1><p role="alert" className="mt-4 text-muted-foreground">Não foi possível carregar as informações.</p><Button className="mt-4" onClick={() => { setState({ kind: 'loading' }); setAttempt((value) => value + 1) }}>Tentar novamente</Button></>
      : <p role="status" className="text-muted-foreground">Carregando seção…</p>}
  </section>
}

export function PublicMenuEntryPage({ kind }: { kind: MenuKind }) {
  const { slug = '' } = useParams()
  const { state, links, retry } = useOutletContext<PublicLayoutContext>()
  if (state.kind === 'loading') return <p role="status">Carregando seção…</p>
  if (state.kind === 'error') return <section><h1 className="text-h1">Seção temporariamente indisponível</h1><Button className="mt-4" onClick={retry}>Tentar novamente</Button></section>
  if (!links.some((route) => route.id === kind)) return <NotFoundPage neutral />
  return <MenuEntryContent key={kind + slug} kind={kind} slug={slug} />
}
