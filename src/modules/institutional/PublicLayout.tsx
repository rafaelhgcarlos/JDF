import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigationType } from 'react-router'
import { PublicContainer } from './PublicContainer'
import { PublicHeader } from './PublicHeader'
import { PublicFooter } from './PublicFooter'
import { emptyPublicMenus, menuKind, publicContact, publicNavigation } from './public-navigation'
import type { MenuState, PublicLayoutContext, PublicMenus, PublicSettingsState } from './public-navigation'
import './public-layout.css'

export function PublicLayout() {
  const [state, setState] = useState<PublicSettingsState>({ kind: 'loading' })
  const [menus, setMenus] = useState<PublicMenus>(emptyPublicMenus)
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
        if (!active || current !== request) return
        const ready = { kind: 'ready', settings } as const
        setState(ready)
        const kinds = publicNavigation(ready).flatMap((route) => menuKind(route) ?? [])
        const next = emptyPublicMenus()
        for (const kind of kinds) next[kind] = { kind: 'loading' }
        setMenus(next)
        await Promise.all(kinds.map(async (kind) => {
          let menu: MenuState
          try {
            const { listMenuEntries } = await import('./public-menu-store')
            menu = { kind: 'ready', entries: await listMenuEntries(kind) }
          } catch { menu = { kind: 'error' } }
          if (active && current === request) setMenus((previous) => ({ ...previous, [kind]: menu }))
        }))
      } catch {
        if (active && current === request) { setState({ kind: 'error' }); setMenus(emptyPublicMenus()) }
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
    state, links: publicNavigation(state), contact: publicContact(state), menus,
    retry: () => { setState({ kind: 'loading' }); setAttempt((value) => value + 1) },
    retryMenus: () => setAttempt((value) => value + 1),
  }

  return <div className="public-layout flex min-h-dvh flex-col bg-background text-foreground theme-colors">
    <a href="#public-content" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-70 focus:rounded-control focus:bg-brand-deep focus:p-3 focus:text-on-brand">Ir para o conteúdo</a>
    <PublicHeader links={context.links} contact={context.contact} menus={menus} retryMenus={context.retryMenus} />
    {state.kind === 'loading' && <p className="sr-only" role="status">Carregando opções de navegação…</p>}
    <main id="public-content" tabIndex={-1} className={'public-content flex flex-1 items-start ' + (pathname === '/' ? 'py-4 sm:py-6' : 'py-12')}>
      <PublicContainer><Outlet context={context} /></PublicContainer>
    </main>
    <PublicFooter {...context} />
  </div>
}
