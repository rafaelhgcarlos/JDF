import { useEffect, useRef, useState } from 'react'
import { ChevronRight, Home, Images, Info, Menu, Package, Phone, Wrench } from 'lucide-react'
import { WhatsAppIcon } from '@/modules/whatsapp/WhatsAppIcon'
import { Link, useLocation } from 'react-router'
import type { MouseEvent } from 'react'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { IconButton } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/shared/ui/accordion'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/shared/ui/sheet'
import { ThemeSelector } from '@/shared/ui/theme-selector'
import { cn } from '@/shared/lib/utils'
import { menuKind, publicRouteActive } from './public-navigation'
import type { PublicContact, PublicMenus, PublicRoute } from './public-navigation'
import { PublicContainer } from './PublicContainer'
import { PublicDesktopNavigation } from './PublicDesktopNavigation'
import { PublicMenuOptions } from './PublicMenuOptions'
import { PublicTopbar } from './PublicTopbar'

const icons = { home: Home, products: Package, services: Wrench, portfolio: Images, about: Info, contact: Phone }

function QuoteLink({ href, drawer = false }: { href: string; drawer?: boolean }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" aria-label="Pedir orçamento pelo WhatsApp"
    className={cn(buttonVariants(), 'whitespace-nowrap', drawer ? 'min-w-0 flex-1 min-h-12 px-2' : 'shrink-0 min-w-11 gap-2 px-0 min-[360px]:px-3 lg:px-4')}>
    <WhatsAppIcon className="size-5!" />
    {drawer ? 'Pedir orçamento' : <>
      <span className="hidden min-[360px]:inline lg:hidden">Orçamento</span>
      <span className="hidden lg:inline">Pedir orçamento</span>
    </>}
  </a>
}

export function PublicHeader({ links, contact, menus, retryMenus }: { links: PublicRoute[]; contact: PublicContact; menus: PublicMenus; retryMenus: () => void }) {
  const { pathname } = useLocation()
  const [compact, setCompact] = useState(false)
  const [open, setOpen] = useState(false)
  const navigated = useRef(false)
  const logo = useRef<HTMLAnchorElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const mobileNav = useRef<HTMLElement>(null)

  useEffect(() => {
    function update() {
      setCompact((current) => window.scrollY > (current ? 24 : 72))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  useEffect(() => {
    const desktop = window.matchMedia?.('(min-width: 64rem)')
    if (!desktop) return
    function resize(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false)
    }
    desktop.addEventListener('change', resize)
    return () => desktop.removeEventListener('change', resize)
  }, [])

  function navigate(href: string, event: MouseEvent<HTMLAnchorElement>) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    navigated.current = pathname !== href
    setOpen(false)
  }

  const hasTopbar = Boolean(contact.location || contact.mapHref || contact.phone || contact.whatsapp || contact.hours)
  return <>
    <PublicTopbar contact={contact} />
    <header className="public-header on-brand sticky top-0 z-30 border-b border-brand-line/60 bg-brand" data-compact={compact} data-has-topbar={hasTopbar}>
    <PublicContainer className="public-header-inner flex min-w-0 items-center justify-between gap-2 lg:gap-3">
      <Link ref={logo} to="/" aria-label="JDF · Início" className="inline-flex min-h-11 shrink-0 items-center rounded-control">
        <BrandLogo variant="orange" surface="institutional" size="md" decorative className="public-header-logo" />
      </Link>
      <PublicDesktopNavigation links={links} menus={menus} retry={retryMenus} />
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <div className="hidden lg:block"><ThemeSelector /></div>
        {contact.whatsapp && <QuoteLink href={contact.whatsapp.href} />}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <IconButton ref={trigger} label="Abrir menu" className="lg:hidden [&_svg]:size-6"><Menu aria-hidden="true" /></IconButton>
          </SheetTrigger>
          <SheetContent className="public-navigation-drawer on-brand flex flex-col overflow-hidden border-0 bg-brand p-4 sm:p-5 lg:hidden" onOpenAutoFocus={(event) => {
            event.preventDefault()
            const active = mobileNav.current?.querySelector<HTMLElement>('[aria-current="page"]') ?? mobileNav.current?.querySelector<HTMLElement>('a,button')
            active?.focus()
          }} onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (navigated.current) {
              navigated.current = false
              requestAnimationFrame(() => document.querySelector<HTMLElement>('#public-content h1')?.focus({ preventScroll: true }))
            } else if (window.matchMedia?.('(min-width: 64rem)').matches) logo.current?.focus()
            else trigger.current?.focus()
          }}>
            <SheetTitle className="sr-only">Menu de navegação</SheetTitle>
            <SheetDescription className="sr-only">Explore a JDF e encontre nossos canais de atendimento.</SheetDescription>
            <div className="shrink-0 border-b border-brand-line pb-4 pe-12">
              <BrandLogo variant="orange" surface="institutional" size="md" decorative />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-3">
              <nav ref={mobileNav} aria-label="Navegação móvel">
                <Accordion type="single" collapsible defaultValue={links.find((route) => menuKind(route) && publicRouteActive(route, pathname))?.id}>
                <ul className="grid gap-1">
                  {links.map((route) => {
                    const { id, path, label } = route
                    const Icon = icons[id]
                    const active = publicRouteActive(route, pathname)
                    const kind = menuKind(route)
                    const row = 'relative flex min-h-13 min-w-0 items-center gap-3 rounded-control px-3 text-start font-medium text-brand-muted outline-offset-[-3px] hover:bg-brand-line/65 hover:text-on-brand aria-[current=page]:bg-brand-line/65 aria-[current=page]:font-bold aria-[current=page]:text-on-brand'
                    const iconLabel = <><Icon aria-hidden="true" className="size-5 shrink-0" /><span className="min-w-0 flex-1">{label}</span><span aria-hidden="true" className="public-drawer-active absolute inset-y-3 start-0 w-0.5 rounded-full bg-accent" /></>
                    return <li key={path}>
                      {kind ? <AccordionItem value={id} className="border-0">
                        <AccordionTrigger aria-current={active ? 'page' : undefined} className={cn(row, 'text-body enabled:hover:text-on-brand')}>{iconLabel}</AccordionTrigger>
                        <AccordionContent className="public-mobile-menu-content pb-1"><PublicMenuOptions route={route} menu={menus[kind]} retry={retryMenus} onNavigate={navigate} mobile /></AccordionContent>
                      </AccordionItem> : <Link to={path} aria-current={active ? 'page' : undefined} onClick={(event) => navigate(path, event)} className={row}>
                          {iconLabel}
                          <ChevronRight aria-hidden="true" className="size-4 shrink-0 opacity-65" />
                        </Link>}
                    </li>
                  })}
                </ul>
                </Accordion>
              </nav>
              {(contact.phone || contact.whatsapp) && <div className="mt-4 space-y-1 border-t border-brand-line pt-4">
                <h2 className="text-h5">Fale com a JDF</h2>
                {contact.phone && <a href={contact.phone.href} aria-label={'Telefone ' + contact.phone.label} className="flex min-h-11 items-center gap-3 rounded-sm text-body-sm text-brand-muted hover:text-on-brand"><Phone aria-hidden="true" className="size-5 shrink-0" /><span className="wrap-anywhere">{contact.phone.label}</span></a>}
                {contact.whatsapp && <a href={contact.whatsapp.href} aria-label={'WhatsApp ' + contact.whatsapp.label} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 rounded-sm text-body-sm text-brand-muted hover:text-on-brand"><WhatsAppIcon className="size-5 shrink-0" /><span className="wrap-anywhere">{contact.whatsapp.label}</span></a>}
              </div>}
            </div>
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-brand-line pt-3 text-body-sm text-brand-muted">
              {contact.whatsapp ? <QuoteLink href={contact.whatsapp.href} drawer /> : 'Aparência'}
              <ThemeSelector showTooltip={false} />
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </PublicContainer>
  </header></>
}
