import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Archive, ArrowDownUp, ChevronLeft, ChevronRight, Ellipsis, LayoutGrid, List, Plus, RotateCcw, Search, Star, Wrench, X } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import * as m from 'motion/react-m'
import { Link, Route, Routes } from 'react-router'
import { toast } from 'sonner'
import { NotFoundPage } from '@/app/NotFoundPage'
import lightning from '@/assets/brand/jdf-lightning-isolated.webp'
import { cn } from '@/shared/lib/utils'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from '@/shared/ui/alert-dialog'
import { Badge } from '@/shared/ui/badge'
import { Button, IconButton } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'
import { ErrorState, LoadingState } from '@/shared/ui/feedback'
import { Skeleton } from '@/shared/ui/skeleton'
import { listServices, saveService, ServiceSaveError, serviceFields } from './service-store'
import type { Service } from './service-store'
import type { ContentStatus } from '@/types/firebase'

const base = '/admin/servicos'
const pageSize = 9
const tabs = [
  ['ALL', 'Todos'], ['PUBLISHED', 'Publicados'], ['DRAFT', 'Rascunhos'], ['ARCHIVED', 'Arquivados'],
] as const
const statusLabels = { PUBLISHED: 'Publicado', DRAFT: 'Rascunho', ARCHIVED: 'Arquivado' }
const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' })
const preferenceKey = 'jdf.admin.services.view'
const ordering = { recent: 'Mais recentes', oldest: 'Mais antigos', name: 'Nome de A a Z' }
type SortOrder = keyof typeof ordering
const ServiceEditorPage = lazy(() => import('./ServiceEditor').then(({ ServiceEditorPage }) => ({ default: ServiceEditorPage })))

function preferredView() {
  try { return localStorage.getItem(preferenceKey) === 'grid' ? 'grid' : 'list' } catch { return 'list' }
}

function ServiceRow({ service, grid, busy, onArchive, onRestore }: {
  service: Service; grid: boolean; busy: boolean; onArchive: (trigger: HTMLButtonElement | null) => void; onRestore: () => void
}) {
  const actions = useRef<HTMLButtonElement>(null)
  const image = service.images?.[0]
  const href = base + '/' + service.id
  return (
    <li className={cn('min-w-0 bg-surface transition-colors motion-reduce:transition-none', grid
      ? 'overflow-hidden rounded-panel border border-border'
      : 'grid grid-cols-[minmax(0,1fr)_2.75rem] items-center gap-x-2 gap-y-2 px-3 py-3 hover:bg-muted/50 sm:grid-cols-[minmax(0,1fr)_7rem_4rem_7rem_2.75rem] sm:px-4 lg:grid-cols-[minmax(0,1fr)_8rem_6rem_9rem_2.75rem]')}>
      <Link to={href} className={cn('group min-w-0 rounded-control', grid ? 'block' : 'col-start-1 row-start-1 flex items-center gap-3')}>
        <span className={cn('relative grid shrink-0 place-items-center overflow-hidden bg-muted text-muted-foreground', grid ? 'aspect-[2/1]' : 'size-12 rounded-control')}>
          {image ? <img src={image.url} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" /> : <Wrench aria-hidden="true" className={grid ? 'size-8' : 'size-5'} />}
        </span>
        <span className={cn('min-w-0 font-semibold group-hover:underline', grid ? 'block truncate px-4 pt-3' : 'line-clamp-2 sm:block sm:truncate')}>{service.name}</span>
      </Link>
      <div className={cn('flex flex-wrap items-center gap-2', grid ? 'px-4 pt-2' : 'col-start-1 row-start-2 sm:col-start-2 sm:row-start-1')}>
        <Badge variant={service.status === 'PUBLISHED' && service.active ? 'success' : 'neutral'}>
          {service.status === 'PUBLISHED' && !service.active ? 'Publicação inativa' : statusLabels[service.status]}
        </Badge>
        {!grid && service.featured && <Star aria-label="Em destaque" role="img" className="size-4 fill-current text-warning sm:hidden" />}
      </div>
      <span className={cn('items-center gap-1.5 text-caption text-muted-foreground', grid ? 'flex px-4 pt-2' : 'col-start-3 row-start-1 hidden sm:flex')}>
        {service.featured ? <><Star aria-hidden="true" className="size-4 fill-current text-warning" /> Sim</> : 'Sem destaque'}
      </span>
      <time className={cn('min-w-0 text-caption text-muted-foreground', grid ? 'inline-block px-4 py-3' : 'col-span-2 col-start-1 row-start-2 justify-self-end text-end sm:col-span-1 sm:col-start-4 sm:row-start-1 sm:justify-self-start sm:text-start')} dateTime={service.updatedAt.toDate().toISOString()}>
        {date.format(service.updatedAt.toDate())}
      </time>
      <div className={cn(grid ? 'float-end me-2' : 'col-start-2 row-start-1 justify-self-end sm:col-start-5')}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><IconButton ref={actions} label={'Ações de ' + service.name}><Ellipsis aria-hidden="true" /></IconButton></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild><Link to={href}>Editar serviço</Link></DropdownMenuItem>
            <DropdownMenuItem asChild><Link to={href + '?previa=1'}>Visualizar prévia</Link></DropdownMenuItem>
            {service.status === 'ARCHIVED'
              ? <DropdownMenuItem disabled={busy} onSelect={onRestore}><RotateCcw aria-hidden="true" /> Restaurar como rascunho</DropdownMenuItem>
              : <DropdownMenuItem disabled={busy} onSelect={() => onArchive(actions.current)}><Archive aria-hidden="true" /> Arquivar serviço</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  )
}

function ServiceList() {
  const [services, setServices] = useState<Service[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [view, setView] = useState(preferredView)
  const [status, setStatus] = useState<typeof tabs[number][0]>('ALL')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortOrder>('recent')
  const reduceMotion = useReducedMotion()
  const [page, setPage] = useState(1)
  const [archiving, setArchiving] = useState<Service | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const archiveTrigger = useRef<HTMLButtonElement | null>(null)
  const searchInput = useRef<HTMLInputElement>(null)
  const normalize = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  const term = normalize(search.trim())
  const counts = { ALL: services?.length ?? 0, PUBLISHED: 0, DRAFT: 0, ARCHIVED: 0 }
  services?.forEach((service) => { counts[service.status] += 1 })
  const filtered = services?.filter((service) =>
    (status === 'ALL' || service.status === status) && normalize(service.name + ' ' + service.slug).includes(term),
  ) ?? []
  if (sort === 'oldest') filtered.reverse()
  if (sort === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, pages)
  const entries = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const grid = view === 'grid'

  useEffect(() => {
    let mounted = true
    void listServices().then((data) => { if (mounted) setServices(data) }, () => { if (mounted) setFailed(true) })
    return () => { mounted = false }
  }, [attempt])

  function selectView(next: 'list' | 'grid') {
    setView(next)
    try { localStorage.setItem(preferenceKey, next) } catch { /* A visualização continua disponível nesta sessão. */ }
  }

  async function changeStatus(service: Service, next: ContentStatus) {
    if (busy) return
    setBusy(true)
    setActionError('')
    try {
      await saveService(serviceFields(service), next, service)
      setArchiving(null)
      toast.success(next === 'ARCHIVED' ? 'Serviço arquivado' : 'Serviço restaurado como rascunho')
      setServices(null)
      setAttempt((value) => value + 1)
    } catch (error) {
      const message = error instanceof ServiceSaveError ? error.message : 'Não foi possível atualizar o serviço. Tente novamente.'
      if (next === 'ARCHIVED') setActionError(message)
      else toast.error(message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="services-title" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="services-title" className="text-h2">Serviços</h2>
        {services?.length !== 0 && <Link to={base + '/novo'} className={buttonVariants()}><Plus aria-hidden="true" /> Novo serviço</Link>}
      </div>
      <div className="space-y-3">
        <div role="group" aria-label="Filtrar por situação" className="grid grid-cols-4 border-b border-border sm:flex sm:flex-wrap sm:gap-x-2">
          {tabs.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={status === value}
              className="relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-t-control px-0.5 text-caption font-semibold text-muted-foreground hover:bg-muted hover:text-foreground active:bg-border aria-pressed:text-foreground sm:min-h-11 sm:flex-row sm:gap-2 sm:px-3 sm:text-body-sm"
              onClick={() => { setStatus(value); setPage(1) }}>
              {label}
              {services && <span className="min-w-4 rounded-full bg-muted px-1 text-center text-[10px] tabular-nums sm:text-caption">{counts[value]}</span>}
              {status === value && <m.span aria-hidden="true" layoutId={reduceMotion ? undefined : 'jdf-service-status'}
                transition={{ type: 'spring', stiffness: 500, damping: 38 }} className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-interactive" />}
            </button>
          ))}
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:max-w-sm">
            <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input ref={searchInput} type="search" aria-label="Buscar serviços" placeholder="Buscar serviços…" value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1) }}
              className={cn('min-h-11 w-full rounded-control border border-input bg-surface ps-9 text-body-sm hover:border-interactive-border [&::-webkit-search-cancel-button]:hidden', search ? 'pe-11' : 'pe-2')} />
            {search && <IconButton label="Limpar busca" className="absolute end-0 top-0" onClick={() => { setSearch(''); setPage(1); searchInput.current?.focus() }}><X aria-hidden="true" /></IconButton>}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="outline" aria-label={'Ordenar serviços · ' + ordering[sort]} className="ms-auto shrink-0 px-2.5">
              <ArrowDownUp aria-hidden="true" /><span className="hidden sm:inline">{ordering[sort]}</span>
            </Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuRadioGroup value={sort} onValueChange={(next) => { setSort(next as SortOrder); setPage(1) }}>
                {Object.entries(ordering).map(([key, label]) => <DropdownMenuRadioItem key={key} value={key}>{label}</DropdownMenuRadioItem>)}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
          <div role="group" aria-label="Visualização" className="flex shrink-0 rounded-control border border-border bg-surface">
            <IconButton label="Visualização em lista" aria-pressed={!grid} className="aria-pressed:bg-muted" onClick={() => selectView('list')}><List aria-hidden="true" /></IconButton>
            <IconButton label="Visualização em grade" aria-pressed={grid} className="aria-pressed:bg-muted" onClick={() => selectView('grid')}><LayoutGrid aria-hidden="true" /></IconButton>
          </div>
        </div>
      </div>
      {failed ? <ErrorState title="Não foi possível carregar os serviços" description="Confira a conexão e tente novamente."
        action={<Button variant="outline" onClick={() => { setFailed(false); setAttempt((value) => value + 1) }}>Tentar novamente</Button>} />
        : !services ? <div role="status" aria-label="Carregando serviços" className="space-y-2">{[1, 2, 3].map((item) => <Skeleton key={item} className="h-18 w-full" />)}</div>
        : entries.length === 0 ? (
          <div className="grid justify-items-center gap-3 rounded-panel bg-surface px-5 py-12 text-center sm:py-16">
            {services.length === 0
              ? <span aria-hidden="true" className="relative mb-1 grid size-20 rotate-[-8deg] place-items-center rounded-panel border border-border bg-muted shadow-sm">
                <img src={lightning} alt="" className="h-12 w-auto rotate-8" />
              </span>
              : <span className="grid size-12 place-items-center rounded-control bg-muted text-muted-foreground"><Search aria-hidden="true" /></span>}
            <h3 className="text-h4">{services.length === 0 ? 'Cadastre seu primeiro serviço' : term ? 'Nenhum serviço corresponde à busca' : 'Nenhum serviço nesta situação'}</h3>
            <p className="max-w-sm text-body-sm text-muted-foreground">{services.length ? 'Altere os filtros para ver outros serviços.' : 'Adicione uma descrição e fotos para apresentar seu trabalho na vitrine.'}</p>
            {services.length ? <Button variant="outline" onClick={() => { setSearch(''); setStatus('ALL'); setPage(1); searchInput.current?.focus() }}>Limpar filtros</Button>
              : <Link to={base + '/novo'} className={buttonVariants()}><Plus aria-hidden="true" /> Novo serviço</Link>}
          </div>
        ) : (
          <div className={cn(!grid && 'overflow-hidden rounded-panel border border-border')}>
            {!grid && <div aria-hidden="true" className="hidden grid-cols-[minmax(0,1fr)_7rem_4rem_7rem_2.75rem] gap-2 bg-muted px-4 py-3 text-caption font-semibold text-muted-foreground sm:grid lg:grid-cols-[minmax(0,1fr)_8rem_6rem_9rem_2.75rem]">
              <span>Serviço</span><span>Situação</span><span>Destaque</span><span>Atualização</span>
            </div>}
            <ul aria-label="Serviços encontrados" className={cn(grid ? 'grid gap-3 sm:grid-cols-2 xl:grid-cols-3' : 'divide-y divide-border')}>
              {entries.map((service) => <ServiceRow key={service.id} service={service} grid={grid} busy={busy}
                onArchive={(trigger) => { archiveTrigger.current = trigger; setActionError(''); setArchiving(service) }}
                onRestore={() => void changeStatus(service, 'DRAFT')} />)}
            </ul>
          </div>
        )}
      {services && entries.length > 0 && <nav aria-label="Paginação dos serviços" className="flex items-center justify-between gap-2 text-body-sm text-muted-foreground">
        <span role="status">{filtered.length} {filtered.length === 1 ? 'serviço' : 'serviços'}</span>
        <div className="flex items-center gap-1">
          <IconButton label="Página anterior" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft aria-hidden="true" /></IconButton>
          <span>{currentPage} de {pages}</span>
          <IconButton label="Próxima página" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}><ChevronRight aria-hidden="true" /></IconButton>
        </div>
      </nav>}
      <AlertDialog open={archiving !== null} onOpenChange={(open) => { if (!open && !busy) setArchiving(null) }}>
        <AlertDialogContent onEscapeKeyDown={(event) => { if (busy) event.preventDefault() }} onCloseAutoFocus={(event) => {
          event.preventDefault()
          const returnTarget = archiveTrigger.current?.isConnected ? archiveTrigger.current : searchInput.current
          returnTarget?.focus()
        }}>
          <AlertDialogTitle>Arquivar serviço?</AlertDialogTitle>
          <AlertDialogDescription>“{archiving?.name}” sairá da vitrine. Você poderá restaurá-lo como rascunho.</AlertDialogDescription>
          {actionError && <p role="alert" className="text-body-sm text-destructive-text">{actionError}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
            <Button variant="destructive" loading={busy} onClick={() => { if (archiving) void changeStatus(archiving, 'ARCHIVED') }}>Arquivar serviço</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}

export function ServicesPage() {
  return <Suspense fallback={<LoadingState title="Abrindo editor…" />}>
    <Routes>
      <Route index element={<ServiceList />} />
      <Route path="novo" element={<ServiceEditorPage />} />
      <Route path=":id" element={<ServiceEditorPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  </Suspense>
}
