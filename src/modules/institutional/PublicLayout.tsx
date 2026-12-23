import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useMatch, useNavigationType } from 'react-router'
import { PublicContainer } from './PublicContainer'
import { PublicHeader } from './PublicHeader'
import { PublicFooter } from './PublicFooter'
import { publicContact, publicNavigation, publicQuoteSubject } from './public-navigation'
import { FloatingWhatsApp } from '@/modules/whatsapp/FloatingWhatsApp'
import { serviceMenuEntry } from '@/modules/services/public-service-model'
import type { PublicServicesState } from '@/modules/services/public-service-model'
import type { MenuEntry, MenuState, PublicLayoutContext, PublicMenus, PublicSettingsState } from './public-navigation'
import './public-layout.css'

export function PublicLayout() {
  const [state, setState] = useState<PublicSettingsState>({ kind: 'loading' })
  const [products, setProducts] = useState<MenuState>({ kind: 'idle' })
  const [services, setServices] = useState<PublicServicesState>({ kind: 'idle' })
  const [quoteEntry, setQuoteEntry] = useState<MenuEntry | null>(null)
  const [attempt, setAttempt] = useState(0)
  const { pathname, hash } = useLocation()
  const serviceMatch = useMatch('/servicos/:slug')
  const contactMatch = useMatch('/contato')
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
        const routes = publicNavigation(ready)
        const showProducts = routes.some(({ id }) => id === 'products')
        const showServices = routes.some(({ id }) => id === 'services')
        setProducts((previous) => !showProducts ? { kind: 'idle' } : previous.kind === 'ready' ? previous : { kind: 'loading' })
        setServices((previous) => !showServices ? { kind: 'idle' } : previous.kind === 'ready' ? previous : { kind: 'loading' })
        const store = showProducts || showServices ? await import('./public-menu-store') : null
        if (!active || current !== request || !store) return
        await Promise.all([showProducts && (async () => {
          let result: MenuState
          try {
            result = { kind: 'ready', entries: await store.listMenuEntries('products') }
          } catch { result = { kind: 'error' } }
          if (active && current === request) setProducts(result)
        })(), showServices && (async () => {
          let result: PublicServicesState
          try {
            result = { kind: 'ready', entries: await store.listPublishedServices() }
          } catch { result = { kind: 'error' } }
          if (active && current === request) setServices(result)
        })()])
      } catch {
        if (active && current === request) {
          setState({ kind: 'error' })
          setProducts({ kind: 'idle' })
          setServices({ kind: 'idle' })
        }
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

  const links = publicNavigation(state)
  const menus: PublicMenus = { products, services: services.kind === 'ready'
    ? { kind: 'ready', entries: services.entries.map(serviceMenuEntry) } : services }
  const currentService = services.kind === 'ready' ? services.entries.find((service) => service.slug === serviceMatch?.params.slug) : undefined
  const entry = currentService ? serviceMenuEntry(currentService) : quoteEntry
  const subject = publicQuoteSubject(currentService && entry ? entry.href : pathname, window.location.origin, links, entry)
  const context: PublicLayoutContext = {
    state, links, contact: publicContact(state, subject), menus, services, setQuoteEntry,
    retry: () => { setState({ kind: 'loading' }); setAttempt((value) => value + 1) },
    retryMenus: () => setAttempt((value) => value + 1),
  }
  const floatingQuote = contactMatch ? undefined : context.contact.whatsapp

  return <div className="public-layout flex min-h-dvh flex-col bg-background text-foreground theme-colors" data-has-whatsapp={Boolean(floatingQuote)}>
    <a href="#public-content" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-70 focus:rounded-control focus:bg-brand-deep focus:p-3 focus:text-on-brand">Ir para o conteúdo</a>
    <PublicHeader links={context.links} contact={context.contact} menus={menus} retryMenus={context.retryMenus} />
    {state.kind === 'loading' && <p className="sr-only" role="status">Carregando opções de navegação…</p>}
    <main id="public-content" tabIndex={-1} className={'public-content flex flex-1 items-start ' + (pathname === '/' ? '' : pathname === '/portfolio' || pathname === '/servicos' || pathname.startsWith('/servicos/') ? 'pt-3 pb-12 sm:pt-6 sm:pb-16' : 'py-12')}>
      {pathname === '/' ? <Outlet context={context} /> : <PublicContainer><Outlet context={context} /></PublicContainer>}
    </main>
    <PublicFooter {...context} />
    {floatingQuote && <FloatingWhatsApp quote={floatingQuote} />}
  </div>
}
