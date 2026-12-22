import { useState } from 'react'
import type { CSSProperties } from 'react'
import { ImageOff } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { responsivePhotoSources } from '@/shared/images/public-image'
import type { PublicImage } from '@/types/firebase'

type PhotoProps = {
  image?: PublicImage
  alt: string
  sizes?: string
  priority?: boolean
  compact?: boolean
  className?: string
  style?: CSSProperties
  onUnavailable?: () => void
}

function MissingPhoto({ compact, missing, className, style }: Pick<PhotoProps, 'compact' | 'className' | 'style'> & { missing?: boolean }) {
  return <div className={cn('grid size-full min-w-0 content-center justify-items-center gap-2 bg-muted px-3 text-center text-muted-foreground', className)} style={style}>
    <ImageOff aria-hidden="true" className={compact ? 'size-5' : 'size-8'} />
    {!compact && <span className="text-body-sm">{missing ? 'Sem fotografia cadastrada' : 'Fotografia indisponível'}</span>}
  </div>
}

function AvailablePhoto({ image, alt, sizes, priority, compact, className, style, onUnavailable }: PhotoProps & { image: PublicImage }) {
  const [attempt, setAttempt] = useState<'responsive' | 'original' | 'failed'>('responsive')
  const sources = sizes && attempt === 'responsive' ? responsivePhotoSources(image) : undefined
  if (attempt === 'failed') return <MissingPhoto compact={compact} className={className} style={style} />

  return <img src={image.url} srcSet={sources} sizes={sources ? sizes : undefined} alt={alt}
    width={image.width} height={image.height} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined}
    decoding="async" className={cn('size-full object-cover', className)} style={style} draggable={false}
    onError={() => {
      setAttempt(sources ? 'original' : 'failed')
      if (!sources) onUnavailable?.()
    }} />
}

export function ResponsivePhoto(props: PhotoProps) {
  return props.image ? <AvailablePhoto key={props.image.url} {...props} image={props.image} />
    : <MissingPhoto compact={props.compact} className={props.className} style={props.style} missing />
}
