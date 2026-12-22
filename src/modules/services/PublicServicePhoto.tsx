import { useState } from 'react'
import { ImageOff } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import type { PublicImage } from '@/types/firebase'

export function servicePhotoSources(image: PublicImage) {
  const url = new URL(image.url)
  // Preserve custom hosts, signed URLs and existing ImageKit transformations.
  if (url.hostname !== 'ik.imagekit.io' || url.search || url.pathname.includes('/tr:')) return undefined
  const widths = [160, 320, 480, 768, 1200, 1600].filter((width) => width < image.width)
  if (!widths.length) return undefined
  return [...widths.map((width) => {
    const sized = new URL(url)
    sized.searchParams.set('tr', 'w-' + width)
    return `${sized.href} ${width}w`
  }), `${image.url} ${image.width}w`].join(', ')
}

function MissingPhoto({ compact, missing }: { compact?: boolean; missing?: boolean }) {
  return <div className="grid size-full min-w-0 content-center justify-items-center gap-2 bg-muted px-3 text-center text-muted-foreground">
    <ImageOff aria-hidden="true" className={compact ? 'size-5' : 'size-8'} />
    {!compact && <span className="text-body-sm">{missing ? 'Sem fotografia cadastrada' : 'Fotografia indisponível'}</span>}
  </div>
}

type PhotoProps = { image?: PublicImage; alt: string; sizes: string; priority?: boolean; compact?: boolean; className?: string }

function AvailablePhoto({ image, alt, sizes, priority, compact, className }: PhotoProps & { image: PublicImage }) {
  const [attempt, setAttempt] = useState<'responsive' | 'original' | 'failed'>('responsive')
  const sources = attempt === 'responsive' ? servicePhotoSources(image) : undefined
  if (attempt === 'failed') return <MissingPhoto compact={compact} />

  return <img src={image.url} srcSet={sources} sizes={sources ? sizes : undefined} alt={alt}
    width={image.width} height={image.height} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined}
    decoding="async" className={cn('size-full object-cover', className)} draggable={false}
    onError={() => setAttempt(sources ? 'original' : 'failed')} />
}

export function PublicServicePhoto(props: PhotoProps) {
  return props.image ? <AvailablePhoto key={props.image.url} {...props} image={props.image} /> : <MissingPhoto compact={props.compact} missing />
}
