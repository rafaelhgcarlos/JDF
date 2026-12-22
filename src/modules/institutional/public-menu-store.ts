import { collection, getDocsFromServer, limit, query, startAfter, where } from 'firebase/firestore'
import { FIRESTORE_COLLECTIONS, getFirebaseFirestore } from '@/lib/firebase'
import type { Firestore, QueryDocumentSnapshot } from 'firebase/firestore'
import { menuEntry } from './public-navigation'
import type { MenuEntry, MenuKind } from './public-navigation'

function menuCollection(kind: MenuKind, db: Firestore) {
  return collection(db, kind === 'products' ? FIRESTORE_COLLECTIONS.CATEGORIES : FIRESTORE_COLLECTIONS.SERVICES)
}

export async function listMenuEntries(kind: MenuKind, db: Firestore = getFirebaseFirestore()) {
  const entries: { entry: MenuEntry; order: number }[] = []
  let cursor: QueryDocumentSnapshot | undefined
  // A consulta sem orderBy inclui categorias antigas que ainda não têm ordem cadastrada.
  for (;;) {
    const page = await getDocsFromServer(query(menuCollection(kind, db), where('status', '==', 'PUBLISHED'),
      where('active', '==', true), limit(50), ...(cursor ? [startAfter(cursor)] : [])))
    for (const item of page.docs) {
      const data = item.data()
      const entry = menuEntry(kind, data.name, data.slug)
      if (entry) entries.push({ entry, order: kind === 'products' && typeof data.order === 'number' ? data.order : 0 })
    }
    if (page.size < 50) break
    cursor = page.docs.at(-1)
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
