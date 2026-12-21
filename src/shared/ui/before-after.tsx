import { useState } from 'react'
import { ChevronsLeftRight } from 'lucide-react'
import type { PublicImage } from '@/types/firebase'
import { cn } from '@/shared/lib/utils'
import './before-after.css'

type Props = {
  before: PublicImage
  after: PublicImage
  interactive?: boolean
  className?: string
}

export function BeforeAfter({ before, after, interactive = true, className }: Props) {
  const [position, setPosition] = useState(50)
  const visible = interactive ? position : 50
  return <div className={cn('before-after relative isolate aspect-[4/3] w-full overflow-hidden bg-muted', className)}>
    <img src={after.url} alt={after.alt} width={after.width} height={after.height} loading={interactive ? 'eager' : 'lazy'} className="absolute inset-0 size-full object-cover" draggable={false} />
    <img src={before.url} alt={before.alt} width={before.width} height={before.height} className="absolute inset-0 size-full object-cover"
      style={{ clipPath: 'inset(0 ' + (100 - visible) + '% 0 0)' }} loading={interactive ? 'eager' : 'lazy'} draggable={false} />
    <span aria-hidden="true" className="pointer-events-none absolute start-2 top-2 rounded-control bg-black/70 px-2 py-1 text-caption font-bold text-white sm:start-3 sm:top-3">Antes</span>
    <span aria-hidden="true" className="pointer-events-none absolute end-2 top-2 rounded-control bg-black/70 px-2 py-1 text-caption font-bold text-white sm:end-3 sm:top-3">Depois</span>
    {interactive && <input className="before-after-range" type="range" min={0} max={100} step={1} value={position}
      aria-label="Comparar antes e depois" aria-valuetext={position + '% antes, ' + (100 - position) + '% depois'}
      onChange={(event) => setPosition(Number(event.target.value))} />}
    <div aria-hidden="true" className="before-after-divider pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-sm"
      style={{ left: visible + '%' }}>
      {interactive && <span className="before-after-handle absolute top-1/2 left-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-brand-deep text-white shadow-overlay">
        <ChevronsLeftRight className="size-5" />
      </span>}
    </div>
  </div>
}
