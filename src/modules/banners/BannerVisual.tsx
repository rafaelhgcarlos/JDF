import type { CSSProperties } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, Monitor, Smartphone } from 'lucide-react'
import lightning from '@/assets/brand/jdf-lightning-isolated.webp'
import { Button, IconButton } from '@/shared/ui/button'
import { cn } from '@/shared/lib/utils'
import { safeBannerDestination } from './banner-model'
import type { BannerContent, BannerTextField } from './banner-model'
import './banner-visual.css'

export type BannerDevice = 'desktop' | 'mobile'

type BannerVisualProps = {
  banner: BannerContent
  preview?: boolean
  device?: 'desktop' | 'auto'
  thumbnail?: boolean
  onEditText?: (field: BannerTextField) => void
}

export function BannerVisual({ banner, preview = false, device = 'auto', thumbnail = false, onEditText }: BannerVisualProps) {
  const destination = safeBannerDestination(banner.destination.trim())
  const label = banner.buttonLabel.trim() || 'Saiba mais'
  const buttonClass = 'banner-cta bg-primary text-primary-foreground'
  const title = banner.title.trim() || 'Título do banner'
  return <div className="banner-container">
    <div className="banner-artwork" data-device={device} data-alignment={banner.alignment} data-thumbnail={thumbnail || undefined}
      data-background={banner.background}
      style={{ '--banner-intensity': Math.max(0, Math.min(100, banner.overlay)) / 100 } as CSSProperties}>
      {banner.image && <img className="banner-photo" src={banner.image.url} alt={thumbnail ? '' : banner.image.alt}
        width={banner.image.width} height={banner.image.height} />}
      <div className="banner-gradient" aria-hidden="true" />
      {!banner.image && banner.background === 'institutional' && <img className="banner-mark" src={lightning} alt="" width={188} height={443} />}
      <div className="banner-copy">
        {preview ? onEditText
          ? <button type="button" className="banner-title banner-edit-target" aria-label="Editar título na prévia" onClick={() => onEditText('title')}>{title}</button>
          : <p className="banner-title">{title}</p>
          : <h2 className="banner-title">{banner.title.trim()}</h2>}
        {onEditText && preview
          ? <button type="button" className="banner-subtitle banner-edit-target" aria-label="Editar subtítulo na prévia" onClick={() => onEditText('subtitle')}>{banner.subtitle.trim() || 'Adicionar subtítulo'}</button>
          : (banner.subtitle.trim() || (preview && !banner.title.trim())) && <p className="banner-subtitle">{banner.subtitle.trim() || 'Adicione uma mensagem para sua vitrine.'}</p>}
        {destination && (preview
          ? onEditText
            ? <button type="button" className={cn(buttonClass, 'banner-edit-target')} aria-label="Editar texto do botão na prévia" onClick={() => onEditText('buttonLabel')}>{label} <ArrowUpRight aria-hidden="true" /></button>
            : <span className={buttonClass}>{label} <ArrowUpRight aria-hidden="true" /></span>
          : <a href={destination} className={cn(buttonClass, 'hover:bg-primary-hover focus-visible:outline-accent')}>{label} <ArrowUpRight aria-hidden="true" /></a>)}
      </div>
    </div>
  </div>
}

export function BannerDevicePicker({ device, onChange }: { device: BannerDevice; onChange: (device: BannerDevice) => void }) {
  return <div role="group" aria-label="Dispositivo da prévia" className="inline-flex w-fit rounded-control border border-border bg-muted p-0.5">
    {([{ value: 'desktop', icon: Monitor, label: 'Desktop' }, { value: 'mobile', icon: Smartphone, label: 'Celular' }] as const).map(({ value, icon: Icon, label }) =>
      <Button key={value} size="sm" variant="ghost" aria-pressed={device === value}
        className={cn('gap-1 px-1.5 text-caption sm:gap-1.5 sm:px-3 sm:text-label', device === value && 'bg-surface text-interactive shadow-raised')}
        onClick={() => onChange(value)}><Icon aria-hidden="true" /> {label}</Button>)}
  </div>
}

export function BannerPreviewCanvas({ banner, device, expanded = false, onEditText }: {
  banner: BannerContent; device: BannerDevice; expanded?: boolean; onEditText?: (field: BannerTextField) => void
}) {
  return <div className={cn('banner-workspace grid min-w-0 place-items-center px-3 py-3 sm:px-5 sm:py-10 xl:min-h-105',
    expanded ? 'flex-1 rounded-panel' : 'rounded-b-panel')}>
    <div className={cn('w-full min-w-0 overflow-hidden rounded-control border border-border bg-surface shadow-overlay',
      device === 'mobile' ? (expanded ? 'max-w-[390px]' : 'max-w-[250px] sm:max-w-[360px]') : (expanded ? 'max-w-7xl' : 'max-w-5xl'))}>
      <div className="flex min-h-8 items-center justify-between gap-2 border-b border-border px-3 text-caption text-muted-foreground">
        <span>Página inicial</span>
        <span>{device === 'desktop' ? 'Panorâmico' : 'Vertical'}</span>
      </div>
      <BannerVisual banner={banner} preview device={device === 'desktop' ? 'desktop' : 'auto'} onEditText={onEditText} />
    </div>
  </div>
}

export function BannerCarouselControls({ count, index, onChange }: { count: number; index: number; onChange: (index: number) => void }) {
  if (count <= 1) return null
  return <div className="mt-2 flex items-center justify-end gap-2" role="group" aria-label="Navegação dos banners">
    <IconButton label="Banner anterior" variant="outline" onClick={() => onChange((index + count - 1) % count)}><ChevronLeft aria-hidden="true" /></IconButton>
    <span role="status" className="min-w-12 text-center text-caption tabular-nums">{index + 1} de {count}</span>
    <IconButton label="Próximo banner" variant="outline" onClick={() => onChange((index + 1) % count)}><ChevronRight aria-hidden="true" /></IconButton>
  </div>
}
