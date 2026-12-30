import { updatePublicRevision } from '@/lib/firebase/public-revision'
import {
  collection, deleteField, doc, getDocFromServer, getDocsFromServer, limit, query, runTransaction,
  serverTimestamp, startAfter, Timestamp, where,
} from 'firebase/firestore'
import type { Firestore, QueryDocumentSnapshot } from 'firebase/firestore'
import { FIRESTORE_COLLECTIONS, getFirebaseFirestore } from '@/lib/firebase'
import type { BannerDocument, ContentStatus } from '@/types/firebase'
import { bannerFields, parseBannerDate, sortBanners, validateBanner } from './banner-model'
import type { Banner, BannerFields } from './banner-model'

function bannersRef(db: Firestore) {
  return collection(db, FIRESTORE_COLLECTIONS.BANNERS)
}

function readBanner(item: QueryDocumentSnapshot): Banner {
  return { ...item.data() as BannerDocument, id: item.id }
}

export async function listBanners(db: Firestore = getFirebaseFirestore()) {
  const snapshot = await getDocsFromServer(bannersRef(db))
  return sortBanners(snapshot.docs.map(readBanner))
}

export async function getBanner(id: string, db: Firestore = getFirebaseFirestore()) {
  const snapshot = await getDocFromServer(doc(bannersRef(db), id))
  return snapshot.exists() ? readBanner(snapshot) : null
}

// Inclui documentos antigos sem ordem e mantém a consulta pública limitada por página.
export async function listPublishedBanners(db: Firestore = getFirebaseFirestore()) {
  const banners: Banner[] = []
  let cursor: QueryDocumentSnapshot | undefined
  for (;;) {
    const page = await getDocsFromServer(query(bannersRef(db),
      where('status', '==', 'PUBLISHED'), where('active', '==', true), limit(50),
      ...(cursor ? [startAfter(cursor)] : [])))
    banners.push(...page.docs.map(readBanner))
    if (page.size < 50) return sortBanners(banners)
    cursor = page.docs.at(-1)
  }
}

export class BannerSaveError extends Error {}
const conflict = () => new BannerSaveError('Os banners foram alterados em outra sessão. Atualize a lista e tente novamente.')

export async function saveBanner(
  fields: BannerFields, status: ContentStatus, previous?: Banner, db: Firestore = getFirebaseFirestore(),
) {
  const invalid = Object.values(validateBanner(fields))[0]
  if (invalid) throw new BannerSaveError(invalid)
  const ref = previous ? doc(bannersRef(db), previous.id) : doc(bannersRef(db))
  const all = previous ? [] : await listBanners(db)
  const maxOrder = all.reduce((max, item) => Math.max(max, item.order ?? 0), -1)
  const order = Math.min(Number.MAX_SAFE_INTEGER, maxOrder + 1)
  const { image, destination, startsAt, endsAt, background, ...content } = fields
  const values = {
    ...content, title: content.title.trim(), subtitle: content.subtitle.trim(),
    buttonLabel: content.buttonLabel.trim(), status, active: status === 'PUBLISHED',
    ...(background !== 'classic' ? { background } : {}),
    ...(image ? { image } : {}),
    ...(destination.trim() ? { destination: destination.trim() } : {}),
    ...(startsAt && endsAt ? {
      startsAt: Timestamp.fromDate(parseBannerDate(startsAt)!), endsAt: Timestamp.fromDate(parseBannerDate(endsAt)!),
    } : {}),
    updatedAt: serverTimestamp(),
  }
  await runTransaction(db, async (transaction) => {
    if (!previous) {
      if (status === 'PUBLISHED') updatePublicRevision(transaction, db)
      transaction.set(ref, { ...values, order, createdAt: serverTimestamp() })
      return
    }
    const current = await transaction.get(ref)
    if (!current.exists() || !previous.updatedAt.isEqual(current.data().updatedAt)) throw conflict()
    if (status === 'PUBLISHED' || previous?.status === 'PUBLISHED') updatePublicRevision(transaction, db)
    transaction.update(ref, {
      ...values, image: values.image ?? deleteField(), destination: values.destination ?? deleteField(),
      startsAt: values.startsAt ?? deleteField(), endsAt: values.endsAt ?? deleteField(),
      ...(previous.background && !values.background ? { background: deleteField() } : {}),
    })
  })
  return ref.id
}

export async function duplicateBanner(banner: Banner, db: Firestore = getFirebaseFirestore()) {
  const fields = bannerFields(banner)
  fields.title = (fields.title.slice(0, 112) + ' (cópia)').trim()
  fields.startsAt = ''
  fields.endsAt = ''
  return saveBanner(fields, 'DRAFT', undefined, db)
}

export async function archiveBanner(banner: Banner, db: Firestore = getFirebaseFirestore()) {
  const ref = doc(bannersRef(db), banner.id)
  await runTransaction(db, async (transaction) => {
    const current = await transaction.get(ref)
    if (!current.exists() || !banner.updatedAt.isEqual(current.data().updatedAt)) throw conflict()
    updatePublicRevision(transaction, db)
    transaction.update(ref, { status: 'ARCHIVED', active: false, updatedAt: serverTimestamp() })
  })
}

export async function reorderBanners(ordered: Banner[], db: Firestore = getFirebaseFirestore()) {
  const changes = ordered.flatMap((banner, order) => banner.order === order ? [] : [{ banner, order }])
  if (!changes.length) return
  await runTransaction(db, async (transaction) => {
    const refs = ordered.map((banner) => doc(bannersRef(db), banner.id))
    const snapshots = await Promise.all(refs.map((ref) => transaction.get(ref)))
    snapshots.forEach((current, index) => {
      if (!current.exists() || !ordered[index]!.updatedAt.isEqual(current.data().updatedAt)) throw conflict()
    })
    if (changes.some(({ banner }) => banner.status === 'PUBLISHED')) updatePublicRevision(transaction, db)
    changes.forEach(({ order }) => transaction.update(refs[order]!, { order, updatedAt: serverTimestamp() }))
  })
}
