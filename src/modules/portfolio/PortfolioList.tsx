import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Archive, ChevronLeft, ChevronRight, Ellipsis, Eye, Globe, Images, Maximize2, Pencil, Plus, Search, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import type { SlideImage } from 'yet-another-react-lightbox'
import { listServices } from '@/modules/services/service-store'
import type { Service } from '@/modules/services/service-store'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from '@/shared/ui/alert-dialog'
import { Button, IconButton } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/shared/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'
import { EmptyState, ErrorState, LoadingState } from '@/shared/ui/feedback'
import { Select } from '@/shared/ui/select'
import { Skeleton } from '@/shared/ui/skeleton'
import { PortfolioMedia, PortfolioPublication } from './PortfolioMedia'
import { PortfolioStatus } from './PortfolioStatus'
import { normalizePortfolioSearch, portfolioFields, portfolioPhotos, portfolioStatus, validatePortfolio } from './portfolio-model'
import type { PortfolioStatus as Status, PortfolioWork } from './portfolio-model'
import { archivePortfolioWork, listPortfolio, PortfolioSaveError, savePortfolioWork } from './portfolio-store'

const base = '/admin/portfolio'
const pageSize = 12
const PortfolioLightbox = lazy(() => import('./PortfolioLightbox').then(({ PortfolioLightbox }) => ({ default: PortfolioLightbox })))
type Data = { works: PortfolioWork[]; services: Service[] }
type Action = { kind: 'publish' | 'archive'; work: PortfolioWork }
const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' })

async function loadData(): Promise<Data> {
  const [works, services] = await Promise.all([listPortfolio(), listServices()])
  return { works, services: services.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')) }
}

function PortfolioTile({ work, serviceName, busy, onPreview, onAction }: {
  work: PortfolioWork
  serviceName?: string
  busy: boolean
  onPreview: (work: PortfolioWork, trigger: HTMLElement) => void
  onAction: (action: Action, trigger: HTMLElement) => void
}) {
  const menu = useRef<HTMLButtonElement>(null)
  const fields = portfolioFields(work)
  const status = portfolioStatus(work)
  const edit = base + '/' + work.id
  return <li className="group min-w-0 overflow-hidden rounded-panel border border-border bg-surface shadow-raised">
    <button type="button" aria-label={'Visualizar ' + work.title} disabled={busy}
      className="relative block w-full overflow-hidden text-start outline-offset-[-3px] focus-visible:z-10"
      onClick={(event) => onPreview(work, event.currentTarget)}>
      <div aria-hidden="true" className="motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-[1.025]">
        <PortfolioMedia fields={fields} interactive={false} />
      </div>
      <span aria-hidden="true" className="absolute bottom-3 end-3 grid size-11 place-items-center rounded-full bg-black/65 text-white"><Maximize2 className="size-5" /></span>
      {fields.layout === 'comparison' && <span className="absolute bottom-3 start-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1.5 text-caption font-semibold text-white">
        <Images aria-hidden="true" className="size-4" /> Antes e depois
      </span>}
    </button>
    <div className="space-y-2 p-3 sm:p-4">
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <Link to={edit} className="line-clamp-2 rounded-sm font-heading font-bold leading-snug wrap-anywhere hover:text-interactive hover:underline">{work.title}</Link>
          <p className="mt-1 line-clamp-1 text-body-sm text-muted-foreground">{serviceName ?? 'Sem serviço disponível'}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><IconButton ref={menu} label={'Ações de ' + work.title} disabled={busy}><Ellipsis aria-hidden="true" /></IconButton></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => { if (menu.current) onPreview(work, menu.current) }}><Eye aria-hidden="true" /> Visualizar</DropdownMenuItem>
            <DropdownMenuItem asChild><Link to={edit}><Pencil aria-hidden="true" /> Editar</Link></DropdownMenuItem>
            {status !== 'PUBLISHED' && <DropdownMenuItem onSelect={() => { if (menu.current) onAction({ kind: 'publish', work }, menu.current) }}><Globe aria-hidden="true" /> Publicar</DropdownMenuItem>}
            {status !== 'ARCHIVED' && <>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive-text" onSelect={() => { if (menu.current) onAction({ kind: 'archive', work }, menu.current) }}><Archive aria-hidden="true" /> Arquivar</DropdownMenuItem>
            </>}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PortfolioStatus status={status} />
        <span className="text-caption text-muted-foreground">{dateFormat.format(work.updatedAt.toDate())}</span>
      </div>
    </div>
  </li>
}

export function PortfolioList() {
  const navigate = useNavigate()
  const [data, setData] = useState<Data | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [search, setSearch] = useState('')
  const [service, setService] = useState('ALL')
  const [status, setStatus] = useState<Status | 'ALL'>('ALL')
  const [page, setPage] = useState(1)
  const [preview, setPreview] = useState<PortfolioWork | null>(null)
  const [lightbox, setLightbox] = useState<{ slides: SlideImage[]; index: number } | null>(null)
  const openingLightbox = useRef(false)
  const [action, setAction] = useState<Action | null>(null)
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const returnFocus = useRef<HTMLElement | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const searchInput = useRef<HTMLInputElement>(null)
  const serviceNames = new Map(data?.services.map(({ id, name }) => [id, name]))
  const term = normalizePortfolioSearch(search)
  const filtered = data?.works.filter((work) => {
    if (status !== 'ALL' && portfolioStatus(work) !== status) return false
    if (service === 'NONE' && work.serviceId && serviceNames.has(work.serviceId)) return false
    if (service !== 'ALL' && service !== 'NONE' && work.serviceId !== service) return false
    return !term || normalizePortfolioSearch([work.title, work.description, serviceNames.get(work.serviceId ?? ''), work.imageCaption,
      work.beforeCaption, work.afterCaption].filter(Boolean).join(' ')).includes(term)
  }) ?? []
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const entries = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  useEffect(() => {
    let active = true
    void loadData().then((value) => { if (active) setData(value) }, () => { if (active) setLoadError(true) })
    return () => { active = false }
  }, [attempt])

  function clearFilters() {
    setSearch('')
    setService('ALL')
    setStatus('ALL')
    setPage(1)
    searchInput.current?.focus()
  }

  function openPreview(work: PortfolioWork, trigger: HTMLElement) {
    returnFocus.current = trigger
    setPreview(work)
  }

  function restoreFocus() {
    requestAnimationFrame(() => (returnFocus.current?.isConnected && !returnFocus.current.matches(':disabled') ? returnFocus.current : heading.current)?.focus())
  }

  function openLightbox(work: PortfolioWork) {
    const media = filtered.flatMap((item) => portfolioPhotos(portfolioFields(item)).map((photo) => ({
      workId: item.id,
      slide: {
        src: photo.image.url, width: photo.image.width, height: photo.image.height, alt: photo.image.alt,
        title: item.title + (photo.slot !== 'image' ? ' · ' + photo.label : ''),
        description: photo.caption || undefined,
      } satisfies SlideImage,
    })))
    if (!media.length) return
    const index = media.findIndex(({ workId }) => workId === work.id)
    if (index < 0) return
    openingLightbox.current = true
    setLightbox({ slides: media.map(({ slide }) => slide), index })
    setPreview(null)
  }

  function selectAction(action: Action, trigger: HTMLElement) {
    if (pending.current) return
    if (action.kind === 'publish') {
      const fields = { ...portfolioFields(action.work), authorized: true }
      if (Object.keys(validatePortfolio(fields, 'PUBLISHED')).length || !serviceNames.has(fields.serviceId)) {
        void navigate(base + '/' + action.work.id + '?publicar=1')
        return
      }
    }
    returnFocus.current = trigger
    setActionError('')
    setAction(action)
  }

  async function confirmAction() {
    if (!action || pending.current) return
    pending.current = true
    setBusy(true)
    setActionError('')
    try {
      if (action.kind === 'archive') await archivePortfolioWork(action.work)
      else await savePortfolioWork({ ...portfolioFields(action.work), authorized: true }, 'PUBLISHED', action.work)
      toast.success(action.kind === 'archive' ? 'Trabalho arquivado.' : 'Trabalho publicado.')
      setAction(null)
      try { setData(await loadData()) } catch { setData(null); setLoadError(true) }
    } catch (error) {
      setActionError(error instanceof PortfolioSaveError ? error.message : 'Não foi possível concluir. Tente novamente.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return <section aria-labelledby="portfolio-title" className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 ref={heading} tabIndex={-1} id="portfolio-title" className="text-h2">Trabalhos realizados</h2>
        <p className="mt-1 text-body-sm text-muted-foreground">Organize as fotografias e mostre os resultados dos seus serviços.</p>
      </div>
      {data?.works.length !== 0 && <Link to={base + '/novo'} className={buttonVariants()}><Plus aria-hidden="true" /> Novo trabalho</Link>}
    </div>
    <div className="grid min-w-0 grid-cols-2 gap-3 rounded-panel border border-border bg-surface p-3 sm:p-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
      <label className="col-span-2 grid min-w-0 gap-2 text-label font-semibold lg:col-span-1">
        Buscar trabalho
        <span className="relative block min-w-0">
          <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input ref={searchInput} type="search" aria-label="Buscar trabalhos" placeholder="Buscar por título ou serviço…" value={search}
            onChange={(event) => { setSearch(event.target.value); setPage(1) }}
            className="min-h-11 w-full min-w-0 rounded-control border border-input bg-input-surface ps-9 pe-11 text-body-sm font-normal [&::-webkit-search-cancel-button]:hidden" />
          {search && <IconButton label="Limpar busca" className="absolute end-0 top-0" onClick={() => { setSearch(''); setPage(1); searchInput.current?.focus() }}><X aria-hidden="true" /></IconButton>}
        </span>
      </label>
      <Select label="Serviço" value={service} onChange={(event) => { setService(event.target.value); setPage(1) }}>
        <option value="ALL">Todos</option>
        <option value="NONE">Sem vínculo disponível</option>
        {data?.services.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
      </Select>
      <Select label="Status" value={status} onChange={(event) => { setStatus(event.target.value as Status | 'ALL'); setPage(1) }}>
        <option value="ALL">Todos</option>
        <option value="PUBLISHED">Publicados</option>
        <option value="DRAFT">Rascunhos</option>
        <option value="ARCHIVED">Arquivados</option>
        <option value="HIDDEN">Ocultos</option>
      </Select>
    </div>
    {loadError ? <ErrorState title="Não foi possível carregar o portfólio" description="Verifique a conexão e tente novamente."
      action={<Button variant="outline" onClick={() => { setLoadError(false); setData(null); setAttempt((value) => value + 1) }}>Tentar novamente</Button>} />
      : !data ? <div role="status" aria-label="Carregando trabalhos" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[1, 2, 3].map((index) => <Skeleton key={index} className="aspect-[4/3] w-full rounded-panel" />)}
      </div> : !data.works.length ? <EmptyState title="Seu portfólio começa aqui" description="Adicione uma fotografia ou um antes e depois do trabalho realizado."
        action={<Link to={base + '/novo'} className={buttonVariants()}><Plus aria-hidden="true" /> Novo trabalho</Link>} />
        : !entries.length ? <EmptyState title="Nenhum trabalho encontrado" description="Altere a busca ou os filtros para ver outros trabalhos."
          action={<Button variant="outline" onClick={clearFilters}>Limpar filtros</Button>} />
          : <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p role="status" className="text-body-sm font-semibold">{filtered.length} {filtered.length === 1 ? 'trabalho' : 'trabalhos'}</p>
              {(search || service !== 'ALL' || status !== 'ALL') && <Button variant="ghost" size="sm" onClick={clearFilters}><X aria-hidden="true" /> Limpar filtros</Button>}
            </div>
            <ul aria-label="Galeria de trabalhos" className="grid min-w-0 gap-4 min-[520px]:grid-cols-2 xl:grid-cols-3">
              {entries.map((work) => <PortfolioTile key={work.id} work={work} serviceName={serviceNames.get(work.serviceId ?? '')}
                busy={busy} onPreview={openPreview} onAction={selectAction} />)}
            </ul>
            {totalPages > 1 && <nav aria-label="Paginação de trabalhos" className="flex items-center justify-end gap-2 text-body-sm text-muted-foreground">
              <IconButton label="Página anterior" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft aria-hidden="true" /></IconButton>
              <span>{currentPage} de {totalPages}</span>
              <IconButton label="Próxima página" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}><ChevronRight aria-hidden="true" /></IconButton>
            </nav>}
          </>}
    <Dialog open={preview !== null} onOpenChange={(open) => { if (!open) setPreview(null) }}>
      <DialogContent className="max-w-4xl p-3 sm:p-6" onCloseAutoFocus={(event) => {
        event.preventDefault()
        if (!openingLightbox.current) restoreFocus()
      }}>
        <DialogTitle>Visualizar trabalho</DialogTitle>
        <DialogDescription>Confira a publicação e amplie as fotografias.</DialogDescription>
        {preview && <div className="mt-4 space-y-3">
          <PortfolioPublication fields={portfolioFields(preview)} serviceName={serviceNames.get(preview.serviceId ?? '')} />
          <div className="flex flex-wrap justify-end gap-2">
            {!!portfolioPhotos(portfolioFields(preview)).length && <Button variant="outline" onClick={() => openLightbox(preview)}><Maximize2 aria-hidden="true" /> Ampliar fotos</Button>}
            <Link to={base + '/' + preview.id} className={buttonVariants()}><Pencil aria-hidden="true" /> Editar trabalho</Link>
          </div>
        </div>}
      </DialogContent>
    </Dialog>
    {lightbox && <Suspense fallback={<div className="fixed inset-0 z-80 grid place-items-center bg-overlay"><LoadingState title="Abrindo galeria…" /></div>}>
      <PortfolioLightbox slides={lightbox.slides} index={lightbox.index} onClose={() => {
        setLightbox(null)
        openingLightbox.current = false
        restoreFocus()
      }} />
    </Suspense>}
    <AlertDialog open={action !== null} onOpenChange={(open) => { if (!open && !busy) setAction(null) }}>
      <AlertDialogContent onEscapeKeyDown={(event) => { if (busy) event.preventDefault() }} onCloseAutoFocus={(event) => { event.preventDefault(); restoreFocus() }}>
        <AlertDialogTitle>{action?.kind === 'archive' ? 'Arquivar trabalho?' : 'Publicar trabalho?'}</AlertDialogTitle>
        <AlertDialogDescription>{action?.kind === 'archive'
          ? '“' + action.work.title + '” sairá da vitrine. Você poderá publicá-lo novamente.'
          : 'Confirme que você possui autorização para divulgar as fotografias de “' + action?.work.title + '” no site da JDF.'}</AlertDialogDescription>
        {actionError && <p role="alert" className="mt-3 text-body-sm text-destructive-text">{actionError}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
          <Button variant={action?.kind === 'archive' ? 'destructive' : 'primary'} loading={busy} onClick={() => void confirmAction()}>
            {action?.kind === 'archive' ? 'Arquivar trabalho' : 'Confirmar e publicar'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>
}
