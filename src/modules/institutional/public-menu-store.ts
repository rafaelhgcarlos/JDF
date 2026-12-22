import { collection, getDocsFromServer, limit, query, startAfter, where } from 'firebase/firestore'
import { FIRESTORE_COLLECTIONS, getFirebaseFirestore } from '@/lib/firebase'
import type { Firestore, QueryDocumentSnapshot } from 'firebase/firestore'
import { menuEntry } from './public-navigation'
import type { MenuEntry, MenuKind } from './public-navigation'
import { publicService, serviceMenuEntry } from '@/modules/services/public-service-model'
import type { PublicService } from '@/modules/services/public-service-model'

function menuCollection(kind: MenuKind, db: Firestore) {
  return collection(db, kind === 'products' ? FIRESTORE_COLLECTIONS.CATEGORIES : FIRESTORE_COLLECTIONS.SERVICES)
}

async function listPublishedDocuments(kind: MenuKind, db: Firestore) {
  const documents: QueryDocumentSnapshot[] = []
  let cursor: QueryDocumentSnapshot | undefined
  // A consulta sem orderBy inclui categorias antigas que ainda não têm ordem cadastrada.
  for (;;) {
    const page = await getDocsFromServer(query(menuCollection(kind, db), where('status', '==', 'PUBLISHED'),
      where('active', '==', true), limit(50), ...(cursor ? [startAfter(cursor)] : [])))
    documents.push(...page.docs)
    if (page.size < 50) break
    cursor = page.docs.at(-1)
  }
  return documents
}

export async function listPublishedServices(db: Firestore = getFirebaseFirestore()): Promise<PublicService[]> {
  const documents = await listPublishedDocuments('services', db)
  return documents.flatMap((item) => publicService(item.id, item.data()) ?? [])
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR') || a.slug.localeCompare(b.slug))
}

export async function listMenuEntries(kind: MenuKind, db: Firestore = getFirebaseFirestore()) {
  if (kind === 'services') return (await listPublishedServices(db)).map(serviceMenuEntry)
  const entries: { entry: MenuEntry; order: number }[] = []
  for (const item of await listPublishedDocuments(kind, db)) {
    const data = item.data()
    const entry = menuEntry(kind, data.name, data.slug)
    if (entry) entries.push({ entry, order: typeof data.order === 'number' ? data.order : 0 })
  }
  return entries.sort((a, b) => a.order - b.order || a.entry.label.localeCompare(b.entry.label, 'pt-BR')).map(({ entry }) => entry)
}

export async function findMenuEntry(kind: MenuKind, slug: string, db: Firestore = getFirebaseFirestore()) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null
  const snapshot = await getDocsFromServer(query(menuCollection(kind, db), where('status', '==', 'PUBLISHED'),
    where('active', '==', true), where('slug', '==', slug), limit(1)))
  const data = snapshot.docs[0]?.data()
  return data ? menuEntry(kind, data.name, data.slug) : null
}
