import { useEffect, useRef, useState } from 'react'
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import type { Announcements, DragEndEvent } from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Archive, ArrowDown, ArrowUp, CalendarClock, Copy, Ellipsis, Eye, GripVertical, Megaphone, Pencil, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from '@/shared/ui/alert-dialog'
import { Button, IconButton } from '@/shared/ui/button'
import { buttonVariants } from '@/shared/ui/button-variants'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'
import { EmptyState, ErrorState, LoadingState } from '@/shared/ui/feedback'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/shared/ui/sheet'
import { cn } from '@/shared/lib/utils'
import { BannerStatus } from './BannerStatus'
import { BannerDevicePicker, BannerPreviewCanvas, BannerVisual } from './BannerVisual'
import type { BannerDevice } from './BannerVisual'
import { bannerContent, bannerState, formatBannerDate } from './banner-model'
import type { Banner } from './banner-model'
import { archiveBanner, BannerSaveError, duplicateBanner, listBanners, reorderBanners } from './banner-store'
import { useBannerClock } from './use-banner-clock'

const base = '/admin/banners'
const noBanners: Banner[] = []
const sortInstructions = { draggable: 'Pressione Espaço para pegar o banner, use as setas para mover, pressione Espaço para soltar. Escape cancela.' }

type RowProps = {
  banner: Banner
  index: number
  count: number
  now: number
  busy: boolean
  onMove: (index: number) => void
  onPreview: (trigger: HTMLButtonElement | null) => void
  onDuplicate: () => void
  onArchive: (trigger: HTMLButtonElement | null) => void
}

function BannerRow({ banner, index, count, now, busy, onMove, onPreview, onDuplicate, onArchive }: RowProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: banner.id, disabled: busy })
  const menu = useRef<HTMLButtonElement>(null)
  const edit = base + '/' + banner.id
  const state = bannerState(banner, now)
  return <li ref={setNodeRef} className={cn('relative grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2 gap-y-3 bg-surface px-2 py-3 sm:grid-cols-[auto_minmax(120px,200px)_minmax(0,1fr)_auto] sm:gap-4 sm:px-4 xl:grid-cols-[auto_minmax(155px,220px)_minmax(0,1fr)_minmax(120px,auto)_auto]', isDragging && 'z-10 rounded-control shadow-overlay ring-2 ring-focus')}
    style={{ transform: transform ? 'translate3d(' + transform.x + 'px,' + transform.y + 'px,0)' : undefined, transition }}>
    <div className="row-span-2 flex flex-col items-center gap-0.5 sm:row-span-1">
      <IconButton ref={setActivatorNodeRef} label={'Reordenar ' + banner.title} data-drag-handle="" disabled={busy}
        className="touch-none text-muted-foreground" {...attributes} {...listeners}><GripVertical aria-hidden="true" /></IconButton>
      <span className="text-caption tabular-nums text-muted-foreground" aria-label={'Posição ' + (index + 1)}>{index + 1}</span>
    </div>
    <Link to={edit} aria-label={'Editar ' + banner.title} className="col-span-2 overflow-hidden rounded-control ring-1 ring-border transition-shadow hover:ring-2 hover:ring-focus sm:col-span-1">
      <div aria-hidden="true"><BannerVisual banner={bannerContent(banner)} preview thumbnail device="desktop" /></div>
    </Link>
    <div className="min-w-0 xl:col-start-3">
      <p className="font-heading font-bold leading-snug wrap-anywhere">{banner.title}</p>
      {banner.subtitle && <p className="mt-0.5 line-clamp-1 text-body-sm text-muted-foreground">{banner.subtitle}</p>}
      <p className="mt-1 flex items-start gap-1.5 text-caption text-muted-foreground">
        <CalendarClock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        {banner.startsAt && banner.endsAt ? <span>{formatBannerDate(banner.startsAt)} até {formatBannerDate(banner.endsAt)}</span> : 'Sem período definido'}
      </p>
      <div className="mt-2 xl:hidden"><BannerStatus state={state} /></div>
    </div>
    <div className="hidden xl:block"><BannerStatus state={state} /></div>
    <div className="flex items-center gap-0.5 self-start xl:self-center">
      <Button variant="ghost" size="sm" className="hidden xl:inline-flex" aria-label={'Visualizar ' + banner.title} disabled={busy} onClick={(event) => onPreview(event.currentTarget)}><Eye aria-hidden="true" /></Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><IconButton ref={menu} label={'Ações de ' + banner.title} disabled={busy}><Ellipsis aria-hidden="true" /></IconButton></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild><Link to={edit}><Pencil aria-hidden="true" /> Editar</Link></DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onPreview(menu.current)}><Eye aria-hidden="true" /> Visualizar</DropdownMenuItem>
          <DropdownMenuItem onSelect={onDuplicate}><Copy aria-hidden="true" /> Duplicar</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={index === 0} onSelect={() => onMove(index - 1)}><ArrowUp aria-hidden="true" /> Mover para cima</DropdownMenuItem>
          <DropdownMenuItem disabled={index === count - 1} onSelect={() => onMove(index + 1)}><ArrowDown aria-hidden="true" /> Mover para baixo</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={state === 'archived'} className="text-destructive-text" onSelect={() => onArchive(menu.current)}><Archive aria-hidden="true" /> Arquivar</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </li>
}

export function BannerList() {
  const [banners, setBanners] = useState<Banner[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const [preview, setPreview] = useState<Banner | null>(null)
  const [device, setDevice] = useState<BannerDevice>('desktop')
  const [archiving, setArchiving] = useState<Banner | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const now = useBannerClock(banners ?? noBanners)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const published = banners?.filter((banner) => bannerState(banner, now) === 'published').length ?? 0

  useEffect(() => {
    let mounted = true
    void listBanners().then((data) => { if (mounted) setBanners(data) }, () => { if (mounted) setLoadError(true) })
    return () => { mounted = false }
  }, [attempt])

  async function perform(action: () => Promise<unknown>, success: string, optimistic?: Banner[]) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setActionError('')
    const previous = banners
    if (optimistic) setBanners(optimistic)
    try {
      await action()
      setArchiving(null)
      toast.success(success)
      try {
        setBanners(await listBanners())
      } catch {
        setBanners(null)
        setLoadError(true)
      }
    } catch (failure) {
      setBanners(previous)
      setActionError(failure instanceof BannerSaveError ? failure.message : 'Não foi possível concluir a alteração. Tente novamente.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  async function move(from: number, to: number) {
    if (!banners || to < 0 || to >= banners.length || from === to) return
    const ordered = arrayMove(banners, from, to)
    await perform(() => reorderBanners(ordered), 'Ordem de exibição atualizada.', ordered)
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || !banners) return
    const from = banners.findIndex((banner) => banner.id === active.id)
    const to = banners.findIndex((banner) => banner.id === over.id)
    if (from >= 0 && to >= 0) void move(from, to)
  }

  function position(id: string | number) { return (banners?.findIndex((item) => item.id === id) ?? -1) + 1 }
  function name(id: string | number) { return banners?.find((item) => item.id === id)?.title ?? 'Banner' }
  const announcements: Announcements = {
    onDragStart: ({ active }) => name(active.id) + ' selecionado, posição ' + position(active.id) + '.',
    onDragOver: ({ active, over }) => over ? name(active.id) + ', posição ' + position(over.id) + '.' : undefined,
    onDragEnd: ({ active, over }) => over ? name(active.id) + ' movido para a posição ' + position(over.id) + '.' : 'Movimento cancelado.',
    onDragCancel: () => 'Movimento cancelado.',
  }

  function restoreFocus(event: Event) {
    event.preventDefault()
    const target = returnFocus.current
    requestAnimationFrame(() => (target?.isConnected && !target.matches(':disabled') ? target : heading.current)?.focus())
  }

  return <section aria-labelledby="banner-list" className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 tabIndex={-1} ref={heading} id="banner-list" className="text-h2">Banners da página inicial</h2>
        <p className="mt-1 text-body-sm text-muted-foreground">Organize as campanhas e comunicações que aparecem na vitrine.</p>
      </div>
      {(!banners || banners.length > 0) && <Link to={base + '/novo'} className={buttonVariants()}><Plus aria-hidden="true" /> Novo banner</Link>}
    </div>
    {loadError ? <ErrorState title="Não foi possível carregar os banners" action={<Button variant="outline" onClick={() => { setLoadError(false); setBanners(null); setAttempt((value) => value + 1) }}>Tentar novamente</Button>} />
      : !banners ? <LoadingState title="Carregando banners…" />
      : !banners.length ? <EmptyState title="Crie o primeiro banner" description="A vitrine apresenta o banner institucional quando não há banners disponíveis." action={<Link to={base + '/novo'} className={buttonVariants()}><Plus aria-hidden="true" /> Novo banner</Link>} />
      : <div className="overflow-hidden rounded-panel border border-border bg-surface shadow-raised">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <Megaphone aria-hidden="true" className="size-5 text-interactive" />
            <h3 className="text-h5">Ordem de exibição</h3>
            <span className="text-caption text-muted-foreground">{banners.length} {banners.length === 1 ? 'banner' : 'banners'}</span>
          </div>
          <span role="status" className="text-body-sm font-semibold text-success">{published} {published === 1 ? 'pronto' : 'prontos'} para exibição</span>
        </div>
        <p className="border-b border-border bg-background/40 px-4 py-2 text-caption text-muted-foreground sm:px-5">Arraste pela alça para reorganizar. A ordem é salva automaticamente. Horários de São Paulo.</p>
        {busy && <p role="status" className="px-4 py-2 text-caption text-muted-foreground">Salvando alterações…</p>}
        {actionError && !archiving && <p role="alert" className="border-b border-border px-4 py-3 text-body-sm text-destructive-text">{actionError}</p>}
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd} accessibility={{ announcements, screenReaderInstructions: sortInstructions }}>
          <SortableContext items={banners.map(({ id }) => id)} strategy={verticalListSortingStrategy}>
            <ol aria-label="Banners em ordem de exibição" className="divide-y divide-border">
              {banners.map((banner, index) => <BannerRow key={banner.id} banner={banner} index={index} count={banners.length} now={now} busy={busy}
                onMove={(to) => void move(index, to)}
                onPreview={(trigger) => { returnFocus.current = trigger; setDevice('desktop'); setPreview(banner) }}
                onDuplicate={() => void perform(() => duplicateBanner(banner), 'Banner duplicado como rascunho.')}
                onArchive={(trigger) => { returnFocus.current = trigger; setActionError(''); setArchiving(banner) }} />)}
            </ol>
          </SortableContext>
        </DndContext>
      </div>}
    <Sheet open={preview !== null} onOpenChange={(open) => { if (!open) setPreview(null) }}>
      <SheetContent className="sm:max-w-4xl" onCloseAutoFocus={restoreFocus}>
        <SheetTitle>Prévia do banner</SheetTitle>
        <SheetDescription>{preview?.title}</SheetDescription>
        <div className="mt-5 flex justify-end"><BannerDevicePicker device={device} onChange={setDevice} /></div>
        {preview && <div className="mt-3 overflow-hidden rounded-panel border border-border"><BannerPreviewCanvas banner={bannerContent(preview)} device={device} /></div>}
      </SheetContent>
    </Sheet>
    <AlertDialog open={archiving !== null} onOpenChange={(open) => { if (!open && !busy) setArchiving(null) }}>
      <AlertDialogContent onCloseAutoFocus={restoreFocus} onEscapeKeyDown={(event) => { if (busy) event.preventDefault() }}>
        <AlertDialogTitle>Arquivar banner?</AlertDialogTitle>
        <AlertDialogDescription>“{archiving?.title}” sairá da vitrine. Você poderá editar e publicar novamente.</AlertDialogDescription>
        {actionError && <p role="alert" className="mt-3 text-body-sm text-destructive-text">{actionError}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
          <Button variant="destructive" loading={busy} onClick={() => { if (archiving) void perform(() => archiveBanner(archiving), 'Banner arquivado.') }}>Arquivar banner</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>
}
