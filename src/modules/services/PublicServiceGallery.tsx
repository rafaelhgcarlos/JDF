import { lazy, Suspense, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Expand } from 'lucide-react'
import { IconButton } from '@/shared/ui/button'
import { cn } from '@/shared/lib/utils'
import type { PublicImage } from '@/types/firebase'
import { PublicServicePhoto } from './PublicServicePhoto'

const Lightbox = lazy(() => import('./PublicServiceLightbox').then(({ PublicServiceLightbox }) => ({ default: PublicServiceLightbox })))

export function PublicServiceGallery({ images, name }: { images: PublicImage[]; name: string }) {
  const [selected, setSelected] = useState(0)
  const [lightbox, setLightbox] = useState<number | null>(null)
  const expand = useRef<HTMLButtonElement>(null)
  const touch = useRef<{ id: number; x: number; y: number } | null>(null)
  const handledTouch = useRef(false)
  const index = Math.min(selected, images.length - 1)
  const image = images[index]

  function move(offset: number) {
    setSelected((current) => Math.max(0, Math.min(images.length - 1, current + offset)))
  }

  function closeLightbox() {
    setLightbox(null)
    requestAnimationFrame(() => expand.current?.focus({ preventScroll: true }))
  }

  if (!image) return <div className="service-gallery-stage overflow-hidden rounded-panel"><PublicServicePhoto alt="" sizes="100vw" /></div>

  return <div role="group" aria-label="Galeria de fotografias" className="min-w-0 space-y-3"
    onKeyDown={(event) => {
      if (lightbox !== null) return
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        move(event.key === 'ArrowLeft' ? -1 : 1)
      }
    }}>
    <div className="relative">
      <button ref={expand} type="button" aria-label={`Ampliar foto ${index + 1} de ${images.length}`}
        className="service-gallery-stage group relative block w-full touch-pan-y touch-pinch-zoom overflow-hidden rounded-panel bg-muted focus-visible:outline-offset-4"
        onClick={(event) => {
          if (!handledTouch.current || event.detail === 0) setLightbox(index)
          handledTouch.current = false
        }}
        onPointerDown={(event) => {
          handledTouch.current = false
          if (event.pointerType === 'touch' && event.isPrimary) touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
        }}
        onPointerCancel={() => { touch.current = null }}
        onPointerUp={(event) => {
          const start = touch.current
          touch.current = null
          if (!start || start.id !== event.pointerId) return
          const dx = event.clientX - start.x
          const dy = event.clientY - start.y
          handledTouch.current = true
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            move(dx < 0 ? 1 : -1)
          } else if (Math.abs(dx) < 10 && Math.abs(dy) < 10) setLightbox(index)
        }}>
        <PublicServicePhoto image={image} alt={image.alt || `Foto ${index + 1} de ${name}`} sizes="(min-width: 1280px) 650px, (min-width: 960px) 54vw, 94vw" priority className="object-contain" />
        <span className="service-gallery-control absolute right-3 top-3 grid size-11 place-items-center rounded-full"><Expand aria-hidden="true" className="size-5" /></span>
      </button>
      {images.length > 1 && <>
        <IconButton label="Foto anterior" disabled={index === 0} onClick={() => move(-1)} className="service-gallery-control absolute start-3 top-1/2 -translate-y-1/2 rounded-full"><ChevronLeft aria-hidden="true" /></IconButton>
        <IconButton label="Próxima foto" disabled={index === images.length - 1} onClick={() => move(1)} className="service-gallery-control absolute end-3 top-1/2 -translate-y-1/2 rounded-full"><ChevronRight aria-hidden="true" /></IconButton>
        <span aria-hidden="true" className="absolute bottom-3 end-3 rounded-full bg-black/75 px-3 py-1.5 text-caption font-semibold text-white tabular-nums">{index + 1} / {images.length}</span>
      </>}
    </div>
    <p role="status" className="sr-only">Foto {index + 1} de {images.length}{image.alt && ` — ${image.alt}`}</p>
    {images.length > 1 && <div role="group" aria-label="Miniaturas" className="flex flex-wrap gap-2 sm:gap-3">
      {images.map((photo, position) => <button key={`${photo.id}-${position}`} type="button" aria-pressed={position === index}
        aria-label={`Ver foto ${position + 1}${photo.alt ? ': ' + photo.alt : ''}`} onClick={() => setSelected(position)}
        className={cn('service-gallery-thumbnail relative aspect-[4/3] w-[calc((100%-1.5rem)/4)] max-w-25 min-w-11 overflow-hidden rounded-control bg-muted', position === index && 'is-selected')}>
        <PublicServicePhoto image={photo} alt="" sizes="100px" compact />
        {position === index && <span className="service-thumbnail-check" aria-hidden="true"><Check className="size-3.5" /></span>}
      </button>)}
    </div>}
    {lightbox !== null && <Suspense fallback={<p role="status" className="text-body-sm text-muted-foreground">Carregando galeria ampliada…</p>}>
      <Lightbox images={images} name={name} index={lightbox} onView={setSelected} onClose={closeLightbox} />
    </Suspense>}
  </div>
}
