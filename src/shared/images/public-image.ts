import { safeHttps } from '@/modules/company-settings/settings-links'
import type { PublicImage } from '@/types/firebase'

export function validPublicImage(value: unknown): value is PublicImage {
  if (!value || typeof value !== 'object') return false
  const image = value as Partial<PublicImage>
  return typeof image.url === 'string' && Boolean(safeHttps(image.url))
    && typeof image.id === 'string' && typeof image.alt === 'string'
    && typeof image.width === 'number' && Number.isSafeInteger(image.width) && image.width > 0
    && typeof image.height === 'number' && Number.isSafeInteger(image.height) && image.height > 0
}

export function responsivePhotoSources(image: PublicImage) {
  const url = new URL(image.url, 'https://example.invalid')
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
