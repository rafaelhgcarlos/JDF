import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router'
import { Container } from '@/shared/ui/layout'
import { PublicHeader } from './PublicHeader'
import { PublicFooter } from './PublicFooter'
import { publicContact, publicNavigation } from './public-navigation'
import type { PublicLayoutContext, PublicSettingsState } from './public-navigation'
import './public-layout.css'

export function PublicLayout() {
  const [state, setState] = useState<PublicSettingsState>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const { pathname, hash } = useLocation()
  const navigationType = useNavigationType()
  const previousPath = useRef(pathname)

  useEffect(() => {
    let active = true
    let request = 0
    async function load() {
      const current = ++request
      try {
        const { readSettings } = await import('@/modules/company-settings/settings-store')
        const settings = await readSettings()
        if (active && current === request) setState({ kind: 'ready', settings })
      } catch {
        if (active && current === request) setState({ kind: 'error' })
      }
    }
    function refresh() {
      if (document.visibilityState === 'visible') void load()
    }
    void load()
    document.addEventListener('visibilitychange', refresh)
    return () => { active = false; document.removeEventListener('visibilitychange', refresh) }
  }, [attempt])

  useEffect(() => {
    if (pathname !== previousPath.current && navigationType !== 'POP' && !hash) document.documentElement.scrollTop = 0
    previousPath.current = pathname
  }, [pathname, hash, navigationType])

  const context: PublicLayoutContext = {
    state, links: publicNavigation(state), contact: publicContact(state),
    retry: () => { setState({ kind: 'loading' }); setAttempt((value) => value + 1) },
  }

  return <div className="on-brand flex min-h-dvh flex-col theme-colors">
    <a href="#public-content" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-70 focus:rounded-control focus:bg-brand-deep focus:p-3">Ir para o conteúdo</a>
    <PublicHeader links={context.links} contact={context.contact} />
    {state.kind === 'loading' && <p className="sr-only" role="status">Carregando opções de navegação…</p>}
    <main id="public-content" tabIndex={-1} className="public-content flex flex-1 items-center py-12">
      <Container><Outlet context={context} /></Container>
    </main>
    <PublicFooter {...context} />
  </div>
}
