import { lazy, Suspense, useRef, useState } from 'react'
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import type { Announcements, DragEndEvent } from '@dnd-kit/core'
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { ArrowDown, ArrowUp, Ellipsis, GripVertical, Image, ImagePlus, Maximize2, Replace, Trash2 } from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import { useAdminAuth } from '@/modules/admin-auth/admin-auth-context'
import { adminToken, sendImage } from '@/shared/images/image-client'
import { cn } from '@/shared/lib/utils'
import { IconButton } from '@/shared/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'
import { LoadingState } from '@/shared/ui/feedback'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/shared/ui/sheet'
import type { PublicImage } from '@/types/firebase'
import { serviceLimits } from './service-store'

const ImageUploader = lazy(() => import('@/shared/ui/image-uploader').then(({ ImageUploader }) => ({ default: ImageUploader })))
const screenReaderInstructions = {
  draggable: 'Pressione Espaço para pegar a foto, use as setas para mover e pressione Espaço para soltar. Escape cancela.',
}
const acceptedImages = { 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'] }
type MediaPanel = { kind: 'upload'; index?: number; file?: File } | { kind: 'preview'; index: number }

function SortablePhoto({ image, sortId, index, count, disabled, onMove, onRemove, onPreview, onReplace }: {
  image: PublicImage; sortId: string; index: number; count: number; disabled: boolean
  onMove: (to: number) => void; onRemove: () => void
  onPreview: (trigger: HTMLButtonElement | null) => void
  onReplace: (trigger: HTMLButtonElement | null) => void
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: sortId, disabled })
  const menu = useRef<HTMLButtonElement>(null)
  const cover = index === 0
  const title = cover ? 'capa' : 'foto ' + (index + 1)
  return (
    <li ref={setNodeRef} style={{
      transform: transform ? 'translate3d(' + transform.x + 'px, ' + transform.y + 'px, 0)' : undefined,
      transition,
    }} className={cn('relative min-w-0 motion-reduce:transition-none!', cover && 'col-span-full', isDragging && 'z-10')}>
      <div className={cn('relative rounded-control bg-muted', cover ? 'aspect-[16/9]' : 'aspect-square')}>
        <button type="button" aria-label={'Ampliar ' + title} onClick={(event) => onPreview(event.currentTarget)}
          className="group/media absolute inset-0 size-full rounded-control text-start">
          <img src={image.url} alt={image.alt} draggable={false} className="size-full rounded-control object-cover" />
          {cover && <span className="absolute start-2 top-2 inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-caption font-semibold">
            <Image aria-hidden="true" className="size-3" /> Capa
          </span>}
          <span className="absolute end-2 bottom-2 hidden rounded-control bg-surface p-2 text-foreground group-hover/media:block group-focus-visible/media:block">
            <Maximize2 aria-hidden="true" className="size-4" />
          </span>
        </button>
        {count > 1 && <IconButton {...attributes} {...listeners} ref={setActivatorNodeRef} label={'Arrastar foto ' + (index + 1)}
          data-drag-handle="" aria-roledescription="foto reordenável" disabled={disabled}
          className="absolute end-1 top-1 touch-none bg-surface/95 hover:bg-surface">
          <GripVertical aria-hidden="true" />
        </IconButton>}
      </div>
      <div className="flex min-w-0 items-center justify-between gap-0.5">
        <span className="min-w-0 truncate text-caption text-muted-foreground" title={image.alt}>{cover ? 'Foto principal' : 'Foto ' + (index + 1)}</span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><IconButton ref={menu} label={'Ações da ' + title} disabled={disabled}><Ellipsis aria-hidden="true" /></IconButton></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => onPreview(menu.current)}><Maximize2 aria-hidden="true" /> Ampliar foto</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onReplace(menu.current)}><Replace aria-hidden="true" /> Substituir foto</DropdownMenuItem>
            {index > 0 && <DropdownMenuItem onSelect={() => onMove(0)}><Image aria-hidden="true" /> Tornar capa</DropdownMenuItem>}
            {index > 0 && <DropdownMenuItem onSelect={() => onMove(index - 1)}><ArrowUp aria-hidden="true" /> Mover para antes</DropdownMenuItem>}
            {index < count - 1 && <DropdownMenuItem onSelect={() => onMove(index + 1)}><ArrowDown aria-hidden="true" /> Mover para depois</DropdownMenuItem>}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onRemove} className="text-destructive-text"><Trash2 aria-hidden="true" /> Remover foto</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  )
}

export function ServiceGallery({ images, onChange, disabled }: {
  images: PublicImage[]; onChange: (images: PublicImage[]) => void; disabled: boolean
}) {
  const { state } = useAdminAuth()
  const [panel, setPanel] = useState<MediaPanel | null>(null)
  const [dropError, setDropError] = useState('')
  const [announcement, setAnnouncement] = useState('')
  const uploading = useRef(false)
  const addButton = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const returnFocus = useRef<HTMLButtonElement | null>(null)
  const hasSpace = images.length < serviceLimits.images
  const keys = images.map((image, index) => images.findIndex((item) => item.id === image.id) === index ? image.id : image.id + ':' + index)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: acceptedImages, maxSize: 20 * 1024 * 1024, minSize: 1, multiple: false,
    noClick: true, noKeyboard: true, disabled: disabled || !hasSpace || panel !== null,
    onDrop: ([file], rejected) => {
      if (file) {
        setDropError('')
        returnFocus.current = addButton.current
        setPanel({ kind: 'upload', file })
      } else if (rejected.length) setDropError('Solte uma foto JPEG, PNG ou WebP de até 20 MiB por vez.')
    },
  })

  function move(from: number, to: number, announce = true) {
    if (from < 0 || from === to || to < 0 || to >= images.length || disabled) return
    onChange(arrayMove(images, from, to))
    if (announce) setAnnouncement(to === 0 ? 'Imagem movida para a capa.' : 'Imagem movida para a posição ' + (to + 1) + '.')
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (over) move(keys.indexOf(String(active.id)), keys.indexOf(String(over.id)), false)
  }

  function open(next: MediaPanel, trigger: HTMLButtonElement | null) {
    setDropError('')
    returnFocus.current = trigger
    setPanel(next)
  }

  const announcements: Announcements = {
    onDragStart: ({ active }) => 'Foto ' + (keys.indexOf(String(active.id)) + 1) + ' selecionada para mover.',
    onDragOver: ({ over }) => over ? 'Posição ' + (keys.indexOf(String(over.id)) + 1) + '.' : undefined,
    onDragEnd: ({ over }) => over ? 'Foto solta na posição ' + (keys.indexOf(String(over.id)) + 1) + '.' : 'Ordem das fotos mantida.',
    onDragCancel: () => 'Reordenação cancelada.',
  }
  const activePhoto = panel?.index === undefined ? undefined : images[panel.index]
  const metadata = activePhoto && { ...activePhoto, fileId: activePhoto.id }

  return <section aria-labelledby="service-gallery" className="space-y-3">
    <div className="flex items-center justify-between gap-2">
      <h3 id="service-gallery" ref={heading} tabIndex={-1} className="text-h4">Galeria</h3>
      <span className="rounded-full bg-muted px-2.5 py-1 text-caption tabular-nums text-muted-foreground">{images.length} de {serviceLimits.images}</span>
    </div>
    {images.length > 0 && <>
      {images.length > 1 && <p className="text-body-sm text-muted-foreground">Arraste as fotos ou use as opções do menu para mudar a ordem.</p>}
      <DndContext sensors={sensors} collisionDetection={closestCenter}
        accessibility={{ announcements, screenReaderInstructions }} onDragEnd={onDragEnd}>
        <SortableContext items={keys} strategy={rectSortingStrategy}>
          <ol aria-label="Fotos do serviço" className="grid grid-cols-3 gap-x-2 gap-y-1">
            {images.map((image, index) => <SortablePhoto key={keys[index]} sortId={keys[index]!} image={image}
              index={index} count={images.length} disabled={disabled} onMove={(to) => move(index, to)}
              onPreview={(trigger) => open({ kind: 'preview', index }, trigger)}
              onReplace={(trigger) => open({ kind: 'upload', index }, trigger)}
              onRemove={() => {
                onChange(images.filter((_, position) => index !== position))
                setAnnouncement('Foto removida da galeria.')
                requestAnimationFrame(() => (addButton.current ?? heading.current)?.focus())
              }} />)}
          </ol>
        </SortableContext>
      </DndContext>
    </>}
    {hasSpace && <div {...getRootProps({ role: 'group', 'aria-label': 'Área de envio de fotos' })}>
      <input {...getInputProps()} />
      <button ref={addButton} type="button" disabled={disabled} onClick={(event) => open({ kind: 'upload' }, event.currentTarget)}
        className={cn('grid min-h-28 w-full justify-items-center content-center gap-1 rounded-panel border border-dashed border-input bg-background px-3 py-4 text-center hover:border-interactive-border hover:bg-muted active:bg-muted', isDragActive && 'border-interactive bg-muted')}>
        <ImagePlus aria-hidden="true" className="mb-1 size-5 text-interactive" />
        <span className="text-label font-semibold">{isDragActive ? 'Solte a foto aqui' : 'Adicionar foto'}</span>
        <span className="text-caption text-muted-foreground">Arraste ou use a câmera e a galeria</span>
      </button>
    </div>}
    {dropError && <p role="alert" className="text-body-sm text-destructive-text">{dropError}</p>}
    <span role="status" className="sr-only">{announcement}</span>
    <Sheet open={panel !== null} onOpenChange={(next) => { if (!next && !uploading.current) setPanel(null) }}>
      <SheetContent className={cn('overflow-y-auto sm:max-w-xl', panel?.kind === 'preview' && 'sm:max-w-3xl')} onCloseAutoFocus={(event) => {
        event.preventDefault()
        const target = returnFocus.current?.isConnected ? returnFocus.current : addButton.current ?? heading.current
        target?.focus()
      }}>
        {panel?.kind === 'preview' && activePhoto && <>
          <SheetTitle>{panel.index === 0 ? 'Foto de capa' : 'Foto ' + (panel.index + 1)}</SheetTitle>
          <SheetDescription>{activePhoto.alt || 'Foto do serviço ampliada.'}</SheetDescription>
          <img src={activePhoto.url} alt={activePhoto.alt} className="mt-5 max-h-[74dvh] w-full rounded-control bg-muted object-contain" />
        </>}
        {panel?.kind === 'upload' && <>
          <SheetTitle>{activePhoto ? 'Substituir foto' : 'Adicionar foto'}</SheetTitle>
          <SheetDescription className="mb-4">Recorte a foto e descreva o que aparece nela.</SheetDescription>
          <Suspense fallback={<LoadingState title="Preparando envio de fotos…" />}>
            <ImageUploader value={metadata ?? null} initialFile={panel.file} onBusyChange={(busy) => { uploading.current = busy }}
              onUpload={async (file, alt, progress) => {
                if (state.kind !== 'authorized') throw new Error('Entre novamente com sua conta administrativa.')
                const form = new FormData()
                form.set('file', file)
                form.set('alt', alt)
                const image = await sendImage('/api/images?folder=servicos&target=service', await adminToken(state.identity.uid), form, progress)
                if (!image) throw new Error('Não foi possível confirmar o envio da imagem.')
                const { fileId, ...metadata } = image
                const next = { ...metadata, id: fileId }
                onChange(panel.index === undefined ? [...images, next] : images.map((item, index) => index === panel.index ? next : item))
                setAnnouncement(activePhoto ? 'Foto substituída.' : 'Foto adicionada à galeria.')
                setPanel(null)
              }} />
          </Suspense>
        </>}
      </SheetContent>
    </Sheet>
  </section>
}
