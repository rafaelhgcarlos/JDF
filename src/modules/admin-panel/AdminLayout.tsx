import { useEffect, useId, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { ArrowUpRight, ChevronDown, Ellipsis, LogOut, PanelLeftClose, PanelLeftOpen, Package } from 'lucide-react'
import { Link, matchPath, NavLink, Outlet, useLocation } from 'react-router'
import { cn } from '@/shared/lib/utils'
import { Avatar } from '@/shared/ui/avatar'
import { Button } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { BrandLogo } from '@/shared/ui/brand-logo'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/shared/ui/sheet'
import { ThemeSelector } from '@/shared/ui/theme-selector'
import { Toast } from '@/shared/ui/toast'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/shared/ui/tooltip'
import { useAdminAuth } from '@/modules/admin-auth/admin-auth-context'
import { availableAdminModules, findAdminModule } from './admin-navigation'
import { UnsavedChangesProvider, useConfirmAdminLeave } from './unsaved-changes'

const moduleLink = 'relative flex min-h-11 min-w-0 items-center gap-3 rounded-control px-3 text-label font-medium text-muted-foreground hover:bg-muted hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:font-semibold aria-[current=page]:text-foreground'
const activeMark = 'before:absolute before:start-0 before:top-1/2 before:h-5 before:w-[3px] before:-translate-y-1/2 before:rounded-full aria-[current=page]:before:bg-primary'
const mobileItem = 'relative flex min-h-15 min-w-0 flex-col items-center justify-center gap-1.5 rounded-control px-1 text-center text-caption font-medium leading-tight text-muted-foreground hover:bg-muted hover:text-foreground [&_svg]:size-5 [&_svg]:shrink-0'

function CatalogMenu({ collapsed = false, mobile = false }) {
  const { pathname } = useLocation()
  const active = findAdminModule(pathname)?.catalog
  const [expanded, setExpanded] = useState(Boolean(active))
  const id = useId()
  return <li>
    <button type="button" aria-label="Catálogo" aria-controls={id} aria-expanded={expanded}
      className={cn(moduleLink, 'w-full', collapsed && 'justify-center px-1', active && 'font-semibold text-foreground')}
      title={collapsed ? 'Catálogo' : undefined} onClick={() => setExpanded(!expanded)}>
      <Package className="size-5 shrink-0 text-interactive" aria-hidden="true" />
      {!collapsed && <><span>Catálogo</span><ChevronDown aria-hidden="true" className={cn('ms-auto size-4 motion-safe:transition-transform duration-(--duration-control)', expanded && 'rotate-180')} /></>}
    </button>
    <ul id={id} hidden={!expanded} className={cn('mt-1 space-y-1', !collapsed && 'ms-4 border-s border-border ps-2')}>
      {availableAdminModules.filter(item => item.catalog).map(({ href, label, icon: Icon }) => {
        const link = <NavLink to={href} aria-label={label} title={collapsed ? label : undefined}
          className={cn(moduleLink, activeMark, collapsed && 'justify-center px-1')}>
          <Icon aria-hidden="true" className="size-5 shrink-0 text-interactive" />{!collapsed && label}
        </NavLink>
        return <li key={href}>{mobile ? <SheetClose asChild>{link}</SheetClose> : link}</li>
      })}
    </ul>
  </li>
}

function Sidebar() {
  const catalogActive = findAdminModule(useLocation().pathname)?.catalog
  const navId = useId()
  const [collapsed, setCollapsed] = useState(false)
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose
  const toggleText = collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'

  return (
    <aside className={cn(
      'admin-sidebar sticky top-0 hidden h-dvh shrink-0 flex-col self-start border-e border-border bg-surface [padding-block:env(safe-area-inset-top)_env(safe-area-inset-bottom)] [padding-inline-start:env(safe-area-inset-left)] lg:flex',
      collapsed ? 'w-[calc(4.75rem+env(safe-area-inset-left))]' : 'w-[calc(16rem+env(safe-area-inset-left))]',
    )}>
      <div className="flex min-h-20 items-center justify-center border-b border-border px-2">
        <Link to="/admin" aria-label="JDF · Início do painel" className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-control">
          <BrandLogo variant="orange" size="md" decorative className={collapsed ? 'w-13' : 'w-[145px]'} />
        </Link>
      </div>
      <nav id={navId} aria-label="Menu lateral" className="min-h-0 flex-1 overflow-y-auto px-3 py-5">
        <ul className="grid gap-1.5">
          {availableAdminModules.map(({ href, label, icon: Icon, segment, catalog }, index) => {
            if (catalog) return availableAdminModules[index - 1]?.catalog ? null : <CatalogMenu key={String(catalogActive)} collapsed={collapsed} />
            return <li key={href}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <NavLink to={href} end={!segment} aria-label={label} className={cn(moduleLink, activeMark, 'outline-offset-[-3px] transition-colors duration-standard aria-[current=page]:bg-[color:var(--admin-sidebar-selected,var(--muted))]', collapsed && 'justify-center px-1')}>
                    <Icon aria-hidden="true" className="size-5 shrink-0 text-interactive" />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </NavLink>
                </TooltipTrigger>
                <TooltipContent side="right">{label}</TooltipContent>
              </Tooltip>
            </li>
          })}
        </ul>
      </nav>
      <div className={cn('mt-auto border-t border-border p-3', collapsed && 'grid place-items-center')}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost" size={collapsed ? 'icon' : 'sm'} aria-label={toggleText}
              aria-controls={navId} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}
              className={collapsed ? undefined : 'w-full justify-start text-muted-foreground'}
            >
              <ToggleIcon aria-hidden="true" />
              {!collapsed && 'Recolher menu'}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right">{toggleText}</TooltipContent>
        </Tooltip>
      </div>
    </aside>
  )
}

function AccountMenu({ email, logOut }: { email: string | null; logOut: () => void }) {
  const confirmLeave = useConfirmAdminLeave()
  const initials = email?.split('@', 1)[0]?.slice(0, 2).toLocaleUpperCase('pt-BR') || 'AD'
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" aria-label={`${initials} · Menu do administrador`} className="gap-2 px-1.5 lg:px-2">
          <Avatar size="sm" initials={initials} className="border border-border text-interactive" />
          <ChevronDown aria-hidden="true" className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-label="Conta administrativa" className="w-64">
        <div className="px-3 py-2">
          <p className="text-label font-semibold">Conta administrativa</p>
          {email && <p className="mt-1 break-all text-caption text-muted-foreground">{email}</p>}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => confirmLeave(logOut)} className="text-destructive-text">
          <LogOut aria-hidden="true" /> Encerrar sessão
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function MobileNavigation({ heading, compactEditor }: { heading: RefObject<HTMLHeadingElement | null>; compactEditor: boolean }) {
  const [open, setOpen] = useState(false)
  const sheetTitle = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const desktop = window.matchMedia?.('(min-width: 64rem)')
    if (!desktop) return
    function onDesktop(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false)
    }
    desktop.addEventListener('change', onDesktop)
    return () => desktop.removeEventListener('change', onDesktop)
  }, [])

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <nav aria-label="Navegação inferior" className={cn('fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] [padding-inline:max(0.5rem,env(safe-area-inset-left))_max(0.5rem,env(safe-area-inset-right))] lg:hidden', compactEditor && 'max-md:hidden')}>
        <ul className="grid auto-cols-fr grid-flow-col">
          {availableAdminModules.filter(({ primary }) => primary).map(({ href, label, icon: Icon, segment }) => (
            <li key={href} className="min-w-0">
              <NavLink
                to={href} end={!segment}
                className={cn(mobileItem, 'aria-[current=page]:font-semibold aria-[current=page]:text-foreground aria-[current=page]:[&_svg]:text-interactive before:absolute before:inset-x-[calc(50%-0.75rem)] before:top-0 before:h-0.5 before:rounded-full aria-[current=page]:before:bg-primary')}
              >
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
          <li className="min-w-0">
            <SheetTrigger asChild>
              <button type="button" className={cn(mobileItem, 'w-full min-w-11')}>
                <Ellipsis aria-hidden="true" />
                Mais
              </button>
            </SheetTrigger>
          </li>
        </ul>
      </nav>
      <SheetContent
        side="bottom"
        className="[padding-inline-start:max(1.25rem,env(safe-area-inset-left))]"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          sheetTitle.current?.focus()
        }}
        onCloseAutoFocus={(event) => {
          if (window.matchMedia?.('(min-width: 64rem)').matches) {
            event.preventDefault()
            heading.current?.focus()
          }
        }}
      >
        <SheetTitle ref={sheetTitle} tabIndex={-1} className="w-fit pe-0">Mais opções</SheetTitle>
        <SheetDescription>Acesse a loja e ajuste a aparência do painel.</SheetDescription>
        <ul className="mt-5 grid gap-2">
          <CatalogMenu mobile />
          {availableAdminModules.filter(({ primary, catalog }) => !primary && !catalog).map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <SheetClose asChild>
                <NavLink to={href} className={cn(moduleLink, activeMark)}>
                  <Icon aria-hidden="true" className="size-5 shrink-0 text-interactive" /> {label}
                </NavLink>
              </SheetClose>
            </li>
          ))}
          <li>
            <SheetClose asChild>
              <Link to="/" className={moduleLink}><ArrowUpRight aria-hidden="true" className="size-5 text-interactive" /> Ver loja</Link>
            </SheetClose>
          </li>
          <li className="flex min-h-11 items-center justify-between gap-3 border-t border-border ps-3 pt-2 text-label font-medium">
            Tema do painel <ThemeSelector showTooltip={false} />
          </li>
        </ul>
      </SheetContent>
    </Sheet>
  )
}

function AdminShell({ email, logOut }: { email: string | null; logOut: () => void }) {
  const { pathname } = useLocation()
  const compactEditor = Boolean(matchPath({ path: '/admin/portfolio/:id', end: true }, pathname))
  const title = findAdminModule(pathname)?.label ?? 'Painel administrativo'
  const heading = useRef<HTMLHeadingElement>(null)
  const previousPath = useRef(pathname)

  useEffect(() => {
    if (pathname !== previousPath.current) heading.current?.focus({ preventScroll: true })
    previousPath.current = pathname
  }, [pathname])

  return (
    <TooltipProvider delayDuration={275}>
      <div className="min-h-dvh bg-background text-foreground theme-colors lg:flex">
        <a href="#admin-conteudo" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-70 focus:rounded-control focus:bg-surface focus:p-3">Ir para o conteúdo</a>
        <Sidebar />
        <div className="min-w-0 flex-1">
          <header className={cn('sticky top-0 z-20 border-b border-border bg-header-surface pt-[env(safe-area-inset-top)] theme-colors [padding-inline:max(1rem,env(safe-area-inset-left))_max(1rem,env(safe-area-inset-right))] sm:[padding-inline:max(1.5rem,env(safe-area-inset-left))_max(1.5rem,env(safe-area-inset-right))] lg:[padding-inline:2rem_max(2rem,env(safe-area-inset-right))]', compactEditor && 'max-md:hidden')}>
            <div className="mx-auto flex min-h-16 max-w-7xl min-w-0 items-center justify-between gap-3 lg:min-h-20">
              <Link to="/admin" aria-label="JDF · Início do painel" className="grid min-h-11 place-items-center rounded-control lg:hidden">
                <BrandLogo surface="theme" size="sm" decorative className="w-24" />
              </Link>
              <h1 ref={heading} tabIndex={-1} className="sr-only min-w-0 text-h4 lg:not-sr-only">{title}</h1>
              <div className="flex shrink-0 items-center gap-1">
                <Link to="/" aria-label="Ver loja" className={buttonVariants({ variant: 'ghost', size: 'sm', className: 'text-muted-foreground' })}>
                  <span className="hidden sm:inline">Ver loja</span><ArrowUpRight aria-hidden="true" />
                </Link>
                <div className="hidden items-center gap-2 lg:flex">
                  <ThemeSelector />
                  <span aria-hidden="true" className="mx-1 h-6 w-px bg-border" />
                </div>
                <AccountMenu email={email} logOut={logOut} />
              </div>
            </div>
          </header>
          <main id="admin-conteudo" tabIndex={-1} className={cn('scroll-mt-24 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-5 [padding-inline:max(1rem,env(safe-area-inset-left))_max(1rem,env(safe-area-inset-right))] sm:pt-7 sm:[padding-inline:max(1.5rem,env(safe-area-inset-left))_max(1.5rem,env(safe-area-inset-right))] lg:pb-12 lg:pt-8 lg:[padding-inline:2rem_max(2rem,env(safe-area-inset-right))]', compactEditor && 'max-md:!p-0')}>
            <div className="mx-auto max-w-7xl min-w-0"><Outlet /></div>
          </main>
        </div>
        <MobileNavigation heading={heading} compactEditor={compactEditor} />
      </div>
    </TooltipProvider>
  )
}

export function AdminLayout() {
  const { state, session } = useAdminAuth()
  if (state.kind !== 'authorized') return null
  return (
    <UnsavedChangesProvider>
      <AdminShell email={state.identity.email} logOut={() => void session.logOut()} />
      <Toast position="top-right" />
    </UnsavedChangesProvider>
  )
}
