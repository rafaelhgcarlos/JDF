import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { ChevronsLeftRight } from 'lucide-react'
import type { PublicImage } from '@/types/firebase'
import { cn } from '@/shared/lib/utils'
import { ResponsivePhoto } from './responsive-photo'
import './before-after.css'

type Props = {
  before: PublicImage
  after: PublicImage
  interactive?: boolean
  className?: string
  sizes?: string
  priority?: boolean
  allowPageScroll?: boolean
  animateHint?: boolean
}

export function BeforeAfter({ before, after, interactive = true, className, sizes, priority = interactive, allowPageScroll = false, animateHint = false }: Props) {
  const [position, setPosition] = useState(50)
  const [unavailable, setUnavailable] = useState<{ before?: string; after?: string }>({})
  const range = useRef<HTMLInputElement>(null)
  const gesture = useRef<{ id: number; x: number; y: number; dragging: boolean } | null>(null)
  const visible = interactive ? position : 50
  const beforeUnavailable = unavailable.before === before.url
  const afterUnavailable = unavailable.after === after.url

  function updatePosition(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    if (!bounds.width) return
    setPosition(Math.round(Math.max(0, Math.min(100, (event.clientX - bounds.left) / bounds.width * 100))))
  }

  function startGesture(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return
    const dragging = event.pointerType === 'mouse'
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging }
    if (dragging) {
      range.current?.focus({ preventScroll: true })
      event.currentTarget.setPointerCapture(event.pointerId)
      updatePosition(event)
    }
  }

  function moveGesture(event: PointerEvent<HTMLDivElement>) {
    const start = gesture.current
    if (!start || start.id !== event.pointerId) return
    if (!start.dragging) {
      const dx = Math.abs(event.clientX - start.x)
      const dy = Math.abs(event.clientY - start.y)
      if (Math.max(dx, dy) < 8) return
      if (dy >= dx) {
        gesture.current = null
        return
      }
      start.dragging = true
      // Touch and pen pointers are implicitly captured by their original target.
      // Keep that capture so vertical browser gestures can still cancel the pointer.
    }
    updatePosition(event)
  }

  function endGesture(event: PointerEvent<HTMLDivElement>) {
    if (gesture.current?.id === event.pointerId) updatePosition(event)
    gesture.current = null
  }

  return <div className={cn('before-after relative isolate aspect-[4/3] w-full overflow-hidden bg-muted', interactive && allowPageScroll && 'before-after-scroll', className)}
    onPointerDown={interactive && allowPageScroll ? startGesture : undefined}
    onPointerMove={interactive && allowPageScroll ? moveGesture : undefined}
    onPointerUp={interactive && allowPageScroll ? endGesture : undefined}
    onPointerCancel={() => { gesture.current = null }}
    onLostPointerCapture={(event) => {
      if (gesture.current?.id === event.pointerId) gesture.current = null
    }}>
    <ResponsivePhoto image={after} alt={after.alt} sizes={sizes} priority={priority} className="absolute inset-0"
      onUnavailable={() => setUnavailable((previous) => ({ ...previous, after: after.url }))} />
    <ResponsivePhoto image={before} alt={before.alt} sizes={sizes} priority={priority} className="absolute inset-0"
      style={{ clipPath: 'inset(0 ' + (100 - visible) + '% 0 0)' }}
      onUnavailable={() => setUnavailable((previous) => ({ ...previous, before: before.url }))} />
    <span aria-hidden="true" className="pointer-events-none absolute start-2 top-2 rounded-control bg-black/70 px-2 py-1 text-caption font-bold text-white sm:start-3 sm:top-3">Antes</span>
    <span aria-hidden="true" className="pointer-events-none absolute end-2 top-2 rounded-control bg-black/70 px-2 py-1 text-caption font-bold text-white sm:end-3 sm:top-3">Depois</span>
    {interactive && <input ref={range} className="before-after-range" type="range" min={0} max={100} step={1} value={position}
      aria-label="Comparar antes e depois" aria-valuetext={position + '% antes, ' + (100 - position) + '% depois'}
      onChange={(event) => setPosition(Number(event.target.value))} />}
    <div aria-hidden="true" className="before-after-divider pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-sm"
      style={{ left: visible + '%' }} />
    {interactive && <span aria-hidden="true" className={cn('before-after-handle pointer-events-none absolute top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-brand-deep text-white shadow-overlay', animateHint && 'before-after-hint')}
      style={{ left: `clamp(22px, ${visible}%, calc(100% - 22px))` }}>
      <ChevronsLeftRight className="size-5" />
    </span>}
    {(beforeUnavailable || afterUnavailable) && <p role="status" className="pointer-events-none absolute bottom-2 start-2 max-w-[calc(100%-4rem)] rounded-control bg-black/80 px-2 py-1 text-caption text-white">
      {beforeUnavailable && afterUnavailable ? 'Fotografias indisponíveis' : beforeUnavailable ? 'Foto de antes indisponível' : 'Foto de depois indisponível'}
    </p>}
  </div>
}
