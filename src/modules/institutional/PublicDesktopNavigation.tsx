import { useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { ChevronDown } from 'lucide-react'
import { LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { Popover } from 'radix-ui'
import { Link, useLocation } from 'react-router'
import { PublicMenuOptions } from './PublicMenuOptions'
import { menuKind, publicRouteActive } from './public-navigation'
import type { MenuKind, MenuState, PublicMenus, PublicRoute } from './public-navigation'

function DesktopLink({ route, onNavigate }: { route: PublicRoute; onNavigate: () => void }) {
  const { pathname } = useLocation()
  const active = publicRouteActive(route, pathname)
  const reduced = useReducedMotion()
  return <Link to={route.path} aria-current={active ? 'page' : undefined} onClick={onNavigate}
    className="public-nav-link relative flex min-h-11 items-center rounded-sm px-2 text-label font-medium whitespace-nowrap text-brand-muted hover:text-on-brand aria-[current=page]:font-semibold aria-[current=page]:text-on-brand xl:px-3">
    {route.label}
    {active && <motion.span aria-hidden="true" layoutId="jdf-active-navigation" className="absolute inset-x-2 bottom-0.5 h-0.5 rounded-full bg-accent"
      transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 32 }} />}
  </Link>
}

function DesktopDropdown({ route, kind, menu, open, show, close, closeLater, cancelClose, retry }: {
  route: PublicRoute; kind: MenuKind; menu: MenuState; open: boolean; show: (kind: MenuKind) => void; close: (kind: MenuKind) => void
  closeLater: (kind: MenuKind) => void; cancelClose: () => void; retry: () => void
}) {
  const trigger = useRef<HTMLButtonElement>(null)
  const escape = useRef(false)
  function enter(event: PointerEvent) {
    if (event.pointerType === 'mouse') show(kind)
  }
  function leave(event: PointerEvent<HTMLLIElement>) {
    if (event.pointerType === 'mouse' && !event.currentTarget.contains(document.activeElement)) closeLater(kind)
  }
  return <li className="relative min-w-0" onPointerEnter={cancelClose} onPointerLeave={leave}>
    <Popover.Root open={open} onOpenChange={(next) => next ? show(kind) : close(kind)}>
      <Popover.Anchor asChild>
        <div className="flex items-center">
          <div onPointerEnter={enter}><DesktopLink route={route} onNavigate={() => close(kind)} /></div>
          <Popover.Trigger asChild>
            <button ref={trigger} type="button" aria-label={'Explorar ' + route.label.toLocaleLowerCase('pt-BR')}
              className="group -ms-1 grid min-h-11 w-8 shrink-0 cursor-pointer place-items-center rounded-sm text-brand-muted hover:bg-brand-line/40 hover:text-on-brand">
              <ChevronDown aria-hidden="true" className="size-3.5 transition-transform duration-standard group-data-[state=open]:rotate-180" />
            </button>
          </Popover.Trigger>
        </div>
      </Popover.Anchor>
      <Popover.Content align="start" sideOffset={8} collisionPadding={16} aria-label={'Opções de ' + route.label.toLocaleLowerCase('pt-BR')}
        className="public-menu-popover z-50 w-80 max-w-[calc(100vw-2rem)] rounded-control border border-border shadow-overlay"
        onPointerEnter={cancelClose} onOpenAutoFocus={(event) => event.preventDefault()} onEscapeKeyDown={() => { escape.current = true }}
        onCloseAutoFocus={(event) => { event.preventDefault(); if (escape.current) { escape.current = false; trigger.current?.focus() } }}>
        <PublicMenuOptions route={route} menu={menu} retry={retry} onNavigate={() => close(kind)} />
      </Popover.Content>
    </Popover.Root>
  </li>
}

export function PublicDesktopNavigation({ links, menus, retry }: { links: PublicRoute[]; menus: PublicMenus; retry: () => void }) {
  const [open, setOpen] = useState<MenuKind | null>(null)
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  function cancelClose() { if (timeout.current !== undefined) clearTimeout(timeout.current) }
  useEffect(() => () => { if (timeout.current !== undefined) clearTimeout(timeout.current) }, [])
  function show(kind: MenuKind) { cancelClose(); setOpen(kind) }
  function close(kind: MenuKind) { cancelClose(); setOpen((current) => current === kind ? null : current) }
  function closeLater(kind: MenuKind) { cancelClose(); timeout.current = setTimeout(() => setOpen((current) => current === kind ? null : current), 170) }

  return <nav aria-label="Navegação principal" className="hidden min-w-0 flex-1 justify-center lg:flex">
    <LayoutGroup id="jdf-public-header">
      <ul className="flex min-w-0 items-center gap-0.5 xl:gap-1.5">
        {links.map((route) => {
          const kind = menuKind(route)
          return kind ? <DesktopDropdown key={route.id} route={route} kind={kind} menu={menus[kind]} open={open === kind}
            show={show} close={close} closeLater={closeLater} cancelClose={cancelClose} retry={retry} />
            : <li key={route.id} onPointerEnter={(event) => { if (event.pointerType === 'mouse') setOpen(null) }}>
              <DesktopLink route={route} onNavigate={() => setOpen(null)} />
            </li>
        })}
      </ul>
    </LayoutGroup>
  </nav>
}
