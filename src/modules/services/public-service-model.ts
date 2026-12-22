import { safeHttps } from '@/modules/company-settings/settings-links'
import type { MenuEntry, MenuState } from '@/modules/institutional/public-navigation'
import type { PublicImage } from '@/types/firebase'

export type PublicService = {
  id: string
  name: string
  slug: string
  summary: string
  description: string
  images: PublicImage[]
  featured: boolean
}

export type PublicServicesState = Exclude<MenuState, { kind: 'ready' }> | { kind: 'ready'; entries: PublicService[] }

export function serviceMenuEntry(service: PublicService): MenuEntry {
  return { label: service.name, slug: service.slug, href: '/servicos/' + service.slug }
}

function validPhoto(value: unknown): value is PublicImage {
  if (!value || typeof value !== 'object') return false
  const image = value as Partial<PublicImage>
  return typeof image.url === 'string' && Boolean(safeHttps(image.url))
    && typeof image.id === 'string' && typeof image.alt === 'string'
    && typeof image.width === 'number' && Number.isSafeInteger(image.width) && image.width > 0
    && typeof image.height === 'number' && Number.isSafeInteger(image.height) && image.height > 0
}

export function publicService(id: string, data: Record<string, unknown>): PublicService | null {
  if (data.status !== 'PUBLISHED' || data.active !== true || typeof data.name !== 'string' || !data.name.trim()
    || typeof data.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.slug)) return null
  return {
    id, name: data.name.trim(), slug: data.slug,
    summary: typeof data.summary === 'string' ? data.summary.trim() : '',
    description: typeof data.description === 'string' ? data.description.trim() : '',
    images: Array.isArray(data.images) ? data.images.filter(validPhoto).slice(0, 4) : [],
    featured: data.featured === true,
  }
}
