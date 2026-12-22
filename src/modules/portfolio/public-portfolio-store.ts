import { collection, getDocsFromServer, limit, query, startAfter, Timestamp, where } from 'firebase/firestore'
import type { Firestore, QueryDocumentSnapshot } from 'firebase/firestore'
import { FIRESTORE_COLLECTIONS, getFirebaseFirestore } from '@/lib/firebase'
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
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : 0 }
}

export async function listPublishedPortfolio(db: Firestore = getFirebaseFirestore()) {
  const works: PublicPortfolioWork[] = []
  let cursor: QueryDocumentSnapshot | undefined
  // Query only authorized publications, including legacy documents without an explicit layout.
  for (;;) {
    const page = await getDocsFromServer(query(collection(db, FIRESTORE_COLLECTIONS.PORTFOLIO),
      where('status', '==', 'PUBLISHED'), where('active', '==', true), where('authorized', '==', true),
      limit(50), ...(cursor ? [startAfter(cursor)] : [])))
    for (const item of page.docs) {
      const work = publicPortfolioWork(item.id, item.data())
      if (work) works.push(work)
    }
    if (page.size < 50) break
    cursor = page.docs.at(-1)
  }
  return works.sort((a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id))
}
