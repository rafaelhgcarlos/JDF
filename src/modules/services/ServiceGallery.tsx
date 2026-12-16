import { lazy, Suspense, useRef, useState } from 'react'
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import type { Announcements, DragEndEvent } from '@dnd-kit/core'
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { ArrowLeft, ArrowRight, GripVertical, ImagePlus, X } from 'lucide-react'
import { useAdminAuth } from '@/modules/admin-auth/admin-auth-context'
import { adminToken, sendImage } from '@/shared/images/image-client'
import { cn } from '@/shared/lib/utils'
import { Button, IconButton } from '@/shared/ui/button'
import { LoadingState } from '@/shared/ui/feedback'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/shared/ui/sheet'
import type { PublicImage } from '@/types/firebase'
import { serviceLimits } from './service-store'

const ImageUploader = lazy(() => import('@/shared/ui/image-uploader').then(({ ImageUploader }) => ({ default: ImageUploader })))

const screenReaderInstructions = {
  draggable: 'Pressione Espaço para pegar a foto, use as setas para mover e pressione Espaço para soltar. Escape cancela.',
}

function SortablePhoto({ image, sortId, index, count, disabled, onMove, onRemove }: {
  image: PublicImage; sortId: string; index: number; count: number; disabled: boolean
  onMove: (to: number) => void; onRemove: () => void
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: sortId, disabled })
  return (
    <li ref={setNodeRef} style={{
      transform: transform ? 'translate3d(' + transform.x + 'px, ' + transform.y + 'px, 0)' : undefined,
      transition,
    }} className={cn('relative min-w-0 overflow-hidden rounded-control border border-border bg-background motion-reduce:transition-none!', isDragging && 'z-10 shadow-overlay ring-2 ring-focus')}>
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <img src={image.url} alt={image.alt} draggable={false} className="size-full object-cover" />
        <span className="absolute start-1.5 top-1.5 rounded bg-surface px-1.5 py-0.5 text-caption font-semibold">
          {index === 0 ? 'Capa' : 'Foto ' + (index + 1)}
        </span>
        <IconButton {...attributes} {...listeners} ref={setActivatorNodeRef} label={'Arrastar foto ' + (index + 1)}
          aria-roledescription="foto reordenável"
          disabled={disabled || count < 2} className="absolute end-0.5 top-0.5 touch-none cursor-grab bg-surface/90 active:cursor-grabbing">
          <GripVertical aria-hidden="true" />
        </IconButton>
      </div>
      <div className="flex justify-between">
        <IconButton label={'Mover foto ' + (index + 1) + ' para a esquerda'} disabled={disabled}
          aria-disabled={index === 0} className="aria-disabled:opacity-50" onClick={() => onMove(index - 1)}><ArrowLeft aria-hidden="true" /></IconButton>
        <IconButton label={'Mover foto ' + (index + 1) + ' para a direita'} disabled={disabled}
          aria-disabled={index === count - 1} className="aria-disabled:opacity-50" onClick={() => onMove(index + 1)}><ArrowRight aria-hidden="true" /></IconButton>
        <IconButton label={'Remover foto ' + (index + 1)} disabled={disabled} onClick={onRemove}><X aria-hidden="true" /></IconButton>
      </div>
    </li>
  )
}

export function ServiceGallery({ images, onChange, disabled }: {
  images: PublicImage[]; onChange: (images: PublicImage[]) => void; disabled: boolean
}) {
  const { state } = useAdminAuth()
  const [open, setOpen] = useState(false)
  const uploading = useRef(false)
  const addButton = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [announcement, setAnnouncement] = useState('')
  const keys = images.map((image, index) => images.findIndex((item) => item.id === image.id) === index ? image.id : image.id + ':' + index)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function move(from: number, to: number, announce = true) {
    if (from < 0 || from === to || to < 0 || to >= images.length || disabled) return
    onChange(arrayMove(images, from, to))
    if (announce) setAnnouncement(to === 0 ? 'Imagem movida para a capa.' : 'Imagem movida para a posição ' + (to + 1) + '.')
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (over) move(keys.indexOf(String(active.id)), keys.indexOf(String(over.id)), false)
  }

  const announcements: Announcements = {
    onDragStart: ({ active }) => 'Foto ' + (keys.indexOf(String(active.id)) + 1) + ' selecionada para mover.',
    onDragOver: ({ over }) => over ? 'Posição ' + (keys.indexOf(String(over.id)) + 1) + '.' : undefined,
    onDragEnd: ({ over }) => over ? 'Foto solta na posição ' + (keys.indexOf(String(over.id)) + 1) + '.' : 'Ordem das fotos mantida.',
    onDragCancel: () => 'Reordenação cancelada.',
  }

  return <section aria-labelledby="service-gallery" className="space-y-3">
    <div className="flex items-baseline justify-between gap-2">
      <h3 id="service-gallery" ref={heading} tabIndex={-1} className="text-h4">Galeria</h3>
      <span className="text-caption text-muted-foreground">{images.length} de {serviceLimits.images}</span>
    </div>
    <p className="text-body-sm text-muted-foreground">A primeira imagem é a capa. Arraste ou use as setas para mudar a ordem.</p>
    {images.length > 0 && <DndContext sensors={sensors} collisionDetection={closestCenter}
      accessibility={{ announcements, screenReaderInstructions }} onDragEnd={onDragEnd}>
      <SortableContext items={keys} strategy={rectSortingStrategy}>
        <ol aria-label="Fotos do serviço" className="grid grid-cols-2 gap-2">
          {images.map((image, index) => <SortablePhoto key={keys[index]} sortId={keys[index]!} image={image}
            index={index} count={images.length} disabled={disabled} onMove={(to) => move(index, to)}
            onRemove={() => {
              onChange(images.filter((_, position) => index !== position))
              setAnnouncement('Foto removida da galeria.')
              requestAnimationFrame(() => addButton.current?.focus())
            }} />)}
        </ol>
      </SortableContext>
    </DndContext>}
    <span role="status" className="sr-only">{announcement}</span>
    <Sheet open={open} onOpenChange={(next) => { if (!uploading.current) setOpen(next) }}>
      {images.length < serviceLimits.images && <SheetTrigger asChild>
        <Button ref={addButton} variant="outline" disabled={disabled} className="w-full border-dashed"><ImagePlus aria-hidden="true" /> Adicionar foto</Button>
      </SheetTrigger>}
      <SheetContent className="overflow-y-auto sm:max-w-xl" onCloseAutoFocus={(event) => {
        event.preventDefault()
        const returnTarget = addButton.current ?? heading.current
        returnTarget?.focus()
      }}>
        <SheetTitle>Adicionar foto</SheetTitle>
        <SheetDescription className="mb-4">Recorte a foto e descreva o que aparece nela.</SheetDescription>
        <Suspense fallback={<LoadingState title="Preparando envio de fotos…" />}>
          <ImageUploader value={null} onRemove={async () => undefined} onBusyChange={(busy) => { uploading.current = busy }}
            onUpload={async (file, alt, progress) => {
              if (state.kind !== 'authorized') throw new Error('Entre novamente com sua conta administrativa.')
              const form = new FormData()
              form.set('file', file)
              form.set('alt', alt)
              const image = await sendImage('/api/images?folder=servicos&target=service', await adminToken(state.identity.uid), form, progress)
              if (!image) throw new Error('Não foi possível confirmar o envio da imagem.')
              const { fileId, ...metadata } = image
              onChange([...images, { ...metadata, id: fileId }])
              setAnnouncement('Foto adicionada à galeria.')
              setOpen(false)
            }} />
        </Suspense>
      </SheetContent>
    </Sheet>
  </section>
}
