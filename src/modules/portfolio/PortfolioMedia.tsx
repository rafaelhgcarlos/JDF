import { ImagePlus, Images } from 'lucide-react'
import type { ReactNode } from 'react'
import { BeforeAfter } from '@/shared/ui/before-after'
import { cn } from '@/shared/lib/utils'
import { photoSlots } from './portfolio-model'
import type { PortfolioFields, PortfolioSlot } from './portfolio-model'

function MissingPhoto({ label }: { label: string }) {
  return <div className="grid size-full min-w-0 content-center justify-items-center gap-2 bg-muted px-2 text-center text-muted-foreground">
    <ImagePlus aria-hidden="true" className="size-7" />
    <span className="text-caption">{label}</span>
  </div>
}

export function PortfolioMedia({ fields, interactive = true, className }: {
  fields: PortfolioFields
  interactive?: boolean
  className?: string
}) {
  if (fields.layout === 'comparison') {
    if (fields.beforeImage && fields.afterImage) return <BeforeAfter before={fields.beforeImage} after={fields.afterImage} interactive={interactive} className={className} />
    return <div className={cn('grid aspect-[4/3] w-full grid-cols-2 divide-x divide-border overflow-hidden bg-muted', className)}>
      {(['beforeImage', 'afterImage'] as const).map((slot) => <div key={slot} className="relative min-w-0 overflow-hidden">
        {fields[slot] ? <img src={fields[slot].url} alt={fields[slot].alt} className="size-full object-cover" /> : <MissingPhoto label={'Foto de ' + photoSlots[slot].label.toLowerCase()} />}
        <span className="pointer-events-none absolute start-2 top-2 rounded-control bg-black/70 px-2 py-1 text-caption font-bold text-white">{photoSlots[slot].label}</span>
      </div>)}
    </div>
  }
  return <div className={cn('aspect-[4/3] w-full overflow-hidden bg-muted', className)}>
    {fields.image ? <img src={fields.image.url} alt={fields.image.alt} width={fields.image.width} height={fields.image.height}
      loading="lazy" className="size-full object-cover" /> : <MissingPhoto label="Nenhuma fotografia" />}
  </div>
}

export function PortfolioCaptions({ fields, compact = false }: { fields: PortfolioFields; compact?: boolean }) {
  const slots: readonly PortfolioSlot[] = fields.layout === 'comparison' ? ['beforeImage', 'afterImage'] : ['image']
  const captions = slots.filter((slot) => fields[slot] && fields[photoSlots[slot].caption].trim())
  if (!captions.length) return null
  return <figcaption className={cn('grid gap-2 border-b border-border bg-background/40 px-3 py-3 text-body-sm text-muted-foreground sm:px-4',
    fields.layout === 'comparison' && 'sm:grid-cols-2',
    compact && 'px-3 py-2 text-caption', compact && fields.layout === 'comparison' && 'grid-cols-2')}>
    {captions.map((slot) => <p key={slot} className="whitespace-pre-line wrap-anywhere">
      {fields.layout === 'comparison' && <strong className="me-1 text-foreground">{photoSlots[slot].label}.</strong>}
      {fields[photoSlots[slot].caption]}
    </p>)}
  </figcaption>
}

export function PortfolioPublication({ fields, serviceName, media, className, compact = false }: {
  fields: PortfolioFields; serviceName?: string; media?: ReactNode; className?: string; compact?: boolean
}) {
  return <article className={cn('min-w-0 overflow-hidden rounded-panel border border-border bg-surface', className)}>
    <figure>
      {media ?? <PortfolioMedia fields={fields} />}
      <PortfolioCaptions fields={fields} compact={compact} />
    </figure>
    <div className={cn('space-y-2 px-4 py-4 sm:px-6 sm:py-5', compact && 'space-y-1 px-3 py-2 sm:px-4 sm:py-2')}>
      <div className="flex flex-wrap items-center gap-2 text-caption text-muted-foreground">
        {serviceName && <span className="font-semibold text-interactive wrap-anywhere">{serviceName}</span>}
        {fields.layout === 'comparison' && <span className="inline-flex items-center gap-1"><Images aria-hidden="true" className="size-4" /> Antes e depois</span>}
      </div>
      <h3 className={cn('text-h3 wrap-anywhere', compact && 'text-h5')}>{fields.title.trim() || 'Título do trabalho'}</h3>
      {fields.description.trim() && <p className="whitespace-pre-line text-body-sm text-muted-foreground wrap-anywhere">{fields.description.trim()}</p>}
    </div>
  </article>
}
