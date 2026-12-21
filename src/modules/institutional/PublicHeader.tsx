import { useEffect, useRef, useState } from 'react'
import { ChevronRight, Home, Images, Info, Menu, MessageCircle, Package, Phone, Wrench } from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { IconButton } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { Container } from '@/shared/ui/layout'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/shared/ui/sheet'
import { ThemeSelector } from '@/shared/ui/theme-selector'
import { cn } from '@/shared/lib/utils'
import type { PublicContact, PublicRoute } from './public-navigation'

const icons = { home: Home, products: Package, services: Wrench, portfolio: Images, about: Info, contact: Phone }

function QuoteLink({ href, drawer = false }: { href: string; drawer?: boolean }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" aria-label="Pedir orçamento pelo WhatsApp"
    className={cn(buttonVariants(), 'whitespace-nowrap', drawer ? 'min-w-0 flex-1 min-h-12 px-2' : 'shrink-0 min-w-11 gap-2 px-0 min-[360px]:px-3 lg:px-4')}>
    <MessageCircle aria-hidden="true" className="size-5!" />
    {drawer ? 'Pedir orçamento' : <>
      <span className="hidden min-[360px]:inline lg:hidden">Orçamento</span>
      <span className="hidden lg:inline">Pedir orçamento</span>
    </>}
  </a>
}

export function PublicHeader({ links, contact }: { links: PublicRoute[]; contact: PublicContact }) {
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

  return <header className="public-header on-brand sticky top-0 z-30 border-b border-brand-line/60 bg-brand pt-[env(safe-area-inset-top)]" data-compact={compact}>
    <Container className="public-header-inner flex min-w-0 items-center justify-between gap-2 lg:gap-4">
      <Link ref={logo} to="/" aria-label="JDF · Início" className="inline-flex min-h-11 shrink-0 items-center rounded-control">
        <BrandLogo variant="orange" surface="institutional" size="md" decorative className="public-header-logo" />
      </Link>
      <nav aria-label="Navegação principal" className="hidden min-w-0 flex-1 justify-center lg:flex">
        <ul className="flex min-w-0 items-center gap-0.5 xl:gap-2">
          {links.map(({ path, label }) => <li key={path}>
            <NavLink to={path} end={path === '/'} className="public-nav-link relative flex min-h-11 items-center rounded-sm px-2 text-label font-medium whitespace-nowrap text-brand-muted hover:text-on-brand aria-[current=page]:font-semibold aria-[current=page]:text-on-brand xl:px-3">{label}</NavLink>
          </li>)}
        </ul>
      </nav>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <div className="hidden lg:block"><ThemeSelector /></div>
        {contact.quoteHref && <QuoteLink href={contact.quoteHref} />}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <IconButton ref={trigger} label="Abrir menu" className="lg:hidden [&_svg]:size-6"><Menu aria-hidden="true" /></IconButton>
          </SheetTrigger>
          <SheetContent className="public-navigation-drawer on-brand flex flex-col overflow-hidden border-0 bg-brand p-4 sm:p-5 lg:hidden" onOpenAutoFocus={(event) => {
            event.preventDefault()
            const active = mobileNav.current?.querySelector<HTMLAnchorElement>('a[aria-current="page"]') ?? mobileNav.current?.querySelector<HTMLAnchorElement>('a')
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
                <ul className="grid gap-1">
                  {links.map(({ id, path, label }) => {
                    const Icon = icons[id]
                    return <li key={path}>
                      <SheetClose asChild>
                        <NavLink to={path} end={path === '/'} onClick={(event) => {
                          navigated.current = pathname !== path && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey
                        }} className="relative flex min-h-13 min-w-0 items-center gap-3 rounded-control px-3 font-medium text-brand-muted outline-offset-[-3px] hover:bg-brand-line/65 hover:text-on-brand aria-[current=page]:bg-brand-line/65 aria-[current=page]:font-bold aria-[current=page]:text-on-brand">
                          <Icon aria-hidden="true" className="size-5 shrink-0" /><span className="min-w-0 flex-1">{label}</span>
                          <ChevronRight aria-hidden="true" className="size-4 shrink-0 opacity-65" />
                          <span aria-hidden="true" className="public-drawer-active absolute inset-y-3 start-0 w-0.5 rounded-full bg-accent" />
                        </NavLink>
                      </SheetClose>
                    </li>
                  })}
                </ul>
              </nav>
              {(contact.phone || contact.whatsapp) && <div className="mt-4 space-y-1 border-t border-brand-line pt-4">
                <h2 className="text-h5">Fale com a JDF</h2>
                {contact.phone && <a href={contact.phone.href} aria-label={'Telefone ' + contact.phone.label} className="flex min-h-11 items-center gap-3 rounded-sm text-body-sm text-brand-muted hover:text-on-brand"><Phone aria-hidden="true" className="size-5 shrink-0" /><span className="wrap-anywhere">{contact.phone.label}</span></a>}
                {contact.whatsapp && <a href={contact.whatsapp.href} aria-label={'WhatsApp ' + contact.whatsapp.label} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 rounded-sm text-body-sm text-brand-muted hover:text-on-brand"><MessageCircle aria-hidden="true" className="size-5 shrink-0" /><span className="wrap-anywhere">{contact.whatsapp.label}</span></a>}
              </div>}
            </div>
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-brand-line pt-3 text-body-sm text-brand-muted">
              {contact.quoteHref ? <QuoteLink href={contact.quoteHref} drawer /> : 'Aparência'}
              <ThemeSelector showTooltip={false} />
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </Container>
  </header>
}
