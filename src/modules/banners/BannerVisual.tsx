import { useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowUpRight, Monitor, Smartphone } from 'lucide-react'
import { Link } from 'react-router'
import lightning from '@/assets/brand/jdf-lightning-isolated.webp'
import { Button } from '@/shared/ui/button'
import { ResponsivePhoto } from '@/shared/ui/responsive-photo'
import { validPublicImage } from '@/shared/images/public-image'
import { Skeleton } from '@/shared/ui/skeleton'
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
  priority?: boolean
}

export function BannerVisual({ banner, preview = false, device = 'auto', thumbnail = false, onEditText, priority = false }: BannerVisualProps) {
  const [unavailable, setUnavailable] = useState<string | null>(null)
  const publicImage = validPublicImage(banner.image) && unavailable !== banner.image.url ? banner.image : undefined
  const image = preview ? banner.image : publicImage
  const destination = safeBannerDestination(banner.destination.trim())
  const label = banner.buttonLabel.trim() || 'Saiba mais'
  const buttonClass = 'banner-cta bg-primary text-primary-foreground'
  const title = banner.title.trim() || 'Título do banner'
  return <div className="banner-container">
    <div className="banner-artwork" data-device={device} data-alignment={banner.alignment} data-thumbnail={thumbnail || undefined}
      data-background={banner.background}
      style={{ '--banner-intensity': Math.max(0, Math.min(100, banner.overlay)) / 100 } as CSSProperties}>
      {image && (preview ? <img className="banner-photo" src={image.url} alt={thumbnail ? '' : image.alt}
        width={image.width} height={image.height} /> : <ResponsivePhoto image={image} alt={image.alt}
        sizes="(min-width: 1600px) 1600px, 100vw" priority={priority} compact className="banner-photo"
        onUnavailable={() => setUnavailable(image.url)} />)}
      <div className="banner-gradient" aria-hidden="true" />
      {!image && (banner.background === 'institutional' || !preview && unavailable) && <img className="banner-mark" src={lightning} alt="" width={188} height={443} />}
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
          : destination.startsWith('/')
            ? <Link to={destination} className={cn(buttonClass, 'hover:bg-primary-hover focus-visible:outline-accent')}>{label} <ArrowUpRight aria-hidden="true" /></Link>
            : <a href={destination} target="_blank" rel="noopener noreferrer" className={cn(buttonClass, 'hover:bg-primary-hover focus-visible:outline-accent')}>{label} <ArrowUpRight aria-hidden="true" /></a>)}
      </div>
    </div>
  </div>
}
export function BannerSkeleton() {
  return <div role="status" aria-label="Carregando banners" className="banner-loading">
    <Skeleton className="block aspect-[4/5] w-full rounded-none min-[481px]:aspect-[5/2]" />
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
