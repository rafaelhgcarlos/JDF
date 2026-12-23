import { collection, doc, documentId, getDocFromServer, getDocsFromServer, limit, orderBy, query, startAfter, Timestamp, where } from 'firebase/firestore'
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

export const PORTFOLIO_PAGE_SIZE = 6
export type PortfolioCursor = QueryDocumentSnapshot
export type PublicPortfolioPageResult = { entries: PublicPortfolioWork[]; cursor?: PortfolioCursor; hasMore: boolean }

function publishedPortfolioQuery(db: Firestore, pageSize: number, serviceId?: string, cursor?: PortfolioCursor) {
  return query(collection(db, FIRESTORE_COLLECTIONS.PORTFOLIO),
    where('status', '==', 'PUBLISHED'), where('active', '==', true), where('authorized', '==', true),
    ...(serviceId ? [where('serviceId', '==', serviceId)] : []),
    orderBy('createdAt', 'desc'), orderBy(documentId(), 'desc'),
    ...(cursor ? [startAfter(cursor)] : []), limit(pageSize))
}

export async function listRecentPortfolio(db: Firestore = getFirebaseFirestore()) {
  const page = await getDocsFromServer(publishedPortfolioQuery(db, 3))
  return page.docs.flatMap((item) => publicPortfolioWork(item.id, item.data()) ?? [])
}

export async function listPublishedPortfolio(
  { serviceId, cursor }: { serviceId?: string; cursor?: PortfolioCursor } = {},
  db: Firestore = getFirebaseFirestore(),
): Promise<PublicPortfolioPageResult> {
  // createdAt is immutable. The document ID resolves timestamp ties even during concurrent edits.
  // One extra document determines whether another page exists without a count query.
  const page = await getDocsFromServer(publishedPortfolioQuery(db, PORTFOLIO_PAGE_SIZE + 1, serviceId, cursor))
  const documents = page.docs.slice(0, PORTFOLIO_PAGE_SIZE)
  return {
    entries: documents.flatMap((item) => publicPortfolioWork(item.id, item.data()) ?? []),
    cursor: documents.at(-1),
    hasMore: page.size > PORTFOLIO_PAGE_SIZE,
  }
}

export async function getPublishedPortfolioWork(id: string, db: Firestore = getFirebaseFirestore()) {
  if (!id || id.includes('/') || id === '.' || id === '..' || new TextEncoder().encode(id).length > 1500) return null
  try {
    const snapshot = await getDocFromServer(doc(db, FIRESTORE_COLLECTIONS.PORTFOLIO, id))
    return snapshot.exists() ? publicPortfolioWork(id, snapshot.data()) : null
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'permission-denied') return null
    throw error
  }
}
