import { collection, doc, documentId, getDocFromServer, getDocsFromServer, limit, orderBy, query, startAfter, Timestamp, where } from 'firebase/firestore'
import type { Firestore, QueryDocumentSnapshot } from 'firebase/firestore'
import { FIRESTORE_COLLECTIONS, getFirebaseFirestore } from '@/lib/firebase'
import { PORTFOLIO_PAGE_SIZE, publicPortfolioWork } from './public-portfolio-model'
import type { PublicPortfolioWork } from './public-portfolio-model'
export { PORTFOLIO_PAGE_SIZE, publicPortfolioWork } from './public-portfolio-model'
export type { PublicPortfolioWork, PublicPortfolioPhoto } from './public-portfolio-model'

function readPublicWork(item: QueryDocumentSnapshot) {
  const data = item.data()
  return publicPortfolioWork(item.id, { ...data, updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : 0 })
}

export type PortfolioCursor = QueryDocumentSnapshot | { createdAt: number; id: string }
export type PublicPortfolioPageResult = { entries: PublicPortfolioWork[]; cursor?: PortfolioCursor; hasMore: boolean }

function publishedPortfolioQuery(db: Firestore, pageSize: number, serviceId?: string, cursor?: PortfolioCursor) {
  const after = cursor && ('createdAt' in cursor
    ? startAfter(Timestamp.fromMillis(cursor.createdAt), cursor.id)
    : startAfter(cursor))
  return query(collection(db, FIRESTORE_COLLECTIONS.PORTFOLIO),
    where('status', '==', 'PUBLISHED'), where('active', '==', true), where('authorized', '==', true),
    ...(serviceId ? [where('serviceId', '==', serviceId)] : []),
    orderBy('createdAt', 'desc'), orderBy(documentId(), 'desc'),
    ...(after ? [after] : []), limit(pageSize))
}

export async function listRecentPortfolio(db: Firestore = getFirebaseFirestore()) {
  const page = await getDocsFromServer(publishedPortfolioQuery(db, 3))
  return page.docs.flatMap((item) => readPublicWork(item) ?? [])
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
    entries: documents.flatMap((item) => readPublicWork(item) ?? []),
    cursor: documents.at(-1),
    hasMore: page.size > PORTFOLIO_PAGE_SIZE,
  }
}

export async function getPublishedPortfolioWork(id: string, db: Firestore = getFirebaseFirestore()) {
  if (!id || id.includes('/') || id === '.' || id === '..' || new TextEncoder().encode(id).length > 1500) return null
  try {
    const snapshot = await getDocFromServer(doc(db, FIRESTORE_COLLECTIONS.PORTFOLIO, id))
    return snapshot.exists() ? readPublicWork(snapshot) : null
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'permission-denied') return null
    throw error
  }
}
