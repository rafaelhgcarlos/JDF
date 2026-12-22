import type { MouseEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { Button } from '@/shared/ui/button'
import { cn } from '@/shared/lib/utils'
import type { MenuState, PublicRoute } from './public-navigation'

export function PublicMenuOptions({ route, menu, retry, onNavigate, mobile = false }: {
  route: PublicRoute
  menu: MenuState
  retry: () => void
  onNavigate: (href: string, event: MouseEvent<HTMLAnchorElement>) => void
  mobile?: boolean
}) {
  const { pathname } = useLocation()
  const products = route.id === 'products'
  const entries = menu.kind === 'ready' ? menu.entries : []
  return <div className={cn('min-w-0', mobile ? 'space-y-1 pl-7 pr-1 pt-1' : 'space-y-2 p-4')}>
    {!mobile && <h2 className="px-2 text-h5">{products ? 'Categorias de produtos' : 'Serviços disponíveis'}</h2>}
    {menu.kind === 'loading' || menu.kind === 'idle' ? <p role="status" className="px-2 py-2 text-body-sm text-muted-foreground">Carregando opções…</p>
      : menu.kind === 'error' ? <div className="space-y-1 px-2"><p role="status" className="text-body-sm text-muted-foreground">Opções temporariamente indisponíveis.</p><Button variant="ghost" size="sm" onClick={retry}>Tentar novamente</Button></div>
      : entries.length ? <ul className={cn('grid gap-0.5', !mobile && 'max-h-72 overflow-y-auto overscroll-contain')}>
        {entries.map((entry) => <li key={entry.href}>
          <Link to={entry.href} aria-current={pathname === entry.href ? 'page' : undefined} onClick={(event) => onNavigate(entry.href, event)}
            className="flex min-h-11 items-center rounded-md px-2 text-body-sm text-muted-foreground hover:bg-muted hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground wrap-anywhere">{entry.label}</Link>
        </li>)}
      </ul> : <p className="px-2 py-2 text-body-sm text-muted-foreground">{products ? 'Categorias ainda indisponíveis.' : 'Serviços ainda indisponíveis.'}</p>}
    <Link to={route.path} onClick={(event) => onNavigate(route.path, event)} aria-current={pathname === route.path ? 'page' : undefined}
      className={cn('flex min-h-11 items-center justify-between gap-2 rounded-sm px-2 font-semibold text-interactive hover:text-interactive-hover hover:underline underline-offset-4', !mobile && 'border-t border-border pt-2', mobile && 'text-body-sm')}>
      {products ? 'Ver todos os produtos' : 'Ver todos os serviços'} <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
    </Link>
  </div>
}
