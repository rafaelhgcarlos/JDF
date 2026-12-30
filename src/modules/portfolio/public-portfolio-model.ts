import { validPublicImage } from '@/shared/images/public-image'
import { photoSlots, slotsForLayout } from './portfolio-model'
import type { PortfolioSlot } from './portfolio-model'
import type { PublicImage } from '@/types/firebase'

export type PublicPortfolioPhoto = { slot: PortfolioSlot; image: PublicImage; label: string; caption: string }
export type PublicPortfolioWork = {
  id: string
  title: string
  description: string
  serviceId: string
  photos: PublicPortfolioPhoto[]
  updatedAt: number
}

function publicText(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

export function publicPortfolioWork(id: string, data: Record<string, unknown>): PublicPortfolioWork | null {
  const title = publicText(data.title)
  if (data.status !== 'PUBLISHED' || data.active !== true || data.authorized !== true || !title) return null
  const layout = data.layout === 'comparison' || data.layout !== 'single' &&
    (data.beforeImage && data.afterImage || !data.image && (data.beforeImage || data.afterImage))
    ? 'comparison' : 'single'
  const photos = slotsForLayout(layout).flatMap((slot) => {
    const image = data[slot]
    return validPublicImage(image) ? [{ slot, image, label: photoSlots[slot].label, caption: publicText(data[photoSlots[slot].caption]) }] : []
  })
  return { id, title, description: publicText(data.description), serviceId: publicText(data.serviceId), photos,
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0 }
}

export const PORTFOLIO_PAGE_SIZE = 6
