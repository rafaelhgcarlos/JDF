import { updatePublicRevision } from '@/lib/firebase/public-revision'
import { collection, deleteField, doc, getDocFromServer, getDocsFromServer, runTransaction, serverTimestamp } from 'firebase/firestore'
import type { Firestore, QueryDocumentSnapshot } from 'firebase/firestore'
import { FIRESTORE_COLLECTIONS, getFirebaseFirestore } from '@/lib/firebase'
import type { ContentStatus, PortfolioDocument } from '@/types/firebase'
import { photoSlots, slotsForLayout, validatePortfolio } from './portfolio-model'
import type { PortfolioFields, PortfolioWork, PortfolioSlot, PortfolioCaption } from './portfolio-model'

function portfolioRef(database: Firestore) {
  return collection(database, FIRESTORE_COLLECTIONS.PORTFOLIO)
}

function readWork(snapshot: QueryDocumentSnapshot): PortfolioWork {
  return { ...snapshot.data() as PortfolioDocument, id: snapshot.id }
}

export async function listPortfolio(database: Firestore = getFirebaseFirestore()) {
  const snapshot = await getDocsFromServer(portfolioRef(database))
  return snapshot.docs.map(readWork).sort((a, b) => b.updatedAt.toMillis() - a.updatedAt.toMillis() || a.id.localeCompare(b.id))
}

export async function getPortfolioWork(id: string, database: Firestore = getFirebaseFirestore()) {
  const snapshot = await getDocFromServer(doc(portfolioRef(database), id))
  return snapshot.exists() ? readWork(snapshot) : null
}

export class PortfolioSaveError extends Error {}
const conflict = () => new PortfolioSaveError('Este trabalho foi alterado em outra sessão. Atualize a página para continuar.')

export async function savePortfolioWork(
  fields: PortfolioFields, status: ContentStatus, previous?: PortfolioWork, database: Firestore = getFirebaseFirestore(),
) {
  const invalid = Object.values(validatePortfolio(fields, status))[0]
  if (invalid) throw new PortfolioSaveError(invalid)
  const ref = previous ? doc(portfolioRef(database), previous.id) : doc(portfolioRef(database))
  const selected = slotsForLayout(fields.layout)
  const media: Partial<Pick<PortfolioDocument, PortfolioSlot | PortfolioCaption>> = {}
  for (const slot of selected) {
    const image = fields[slot]
    const caption = photoSlots[slot].caption
    if (image) {
      media[slot] = { ...image, alt: image.alt.trim() }
      if (fields[caption].trim()) media[caption] = fields[caption].trim()
    }
  }
  const values = {
    title: fields.title.trim(), description: fields.description.trim(), layout: fields.layout,
    authorized: fields.authorized, status, active: status === 'PUBLISHED',
    ...(fields.serviceId ? { serviceId: fields.serviceId } : {}), ...media, updatedAt: serverTimestamp(),
  }
  await runTransaction(database, async (transaction) => {
    const current = previous ? await transaction.get(ref) : null
    if (previous && (!current?.exists() || !previous.updatedAt.isEqual(current.data().updatedAt))) throw conflict()
    if (status === 'PUBLISHED') {
      const related = await transaction.get(doc(database, FIRESTORE_COLLECTIONS.SERVICES, fields.serviceId))
      if (!related.exists()) throw new PortfolioSaveError('O serviço selecionado não está disponível. Escolha outro serviço.')
    }
    if (status === 'PUBLISHED' || previous?.status === 'PUBLISHED') updatePublicRevision(transaction, database)
    if (!previous) {
      transaction.set(ref, { ...values, createdAt: serverTimestamp() })
      return
    }
    const changes = {
      ...values, serviceId: values.serviceId ?? deleteField(),
      image: media.image ?? deleteField(), beforeImage: media.beforeImage ?? deleteField(), afterImage: media.afterImage ?? deleteField(),
      imageCaption: media.imageCaption ?? deleteField(), beforeCaption: media.beforeCaption ?? deleteField(), afterCaption: media.afterCaption ?? deleteField(),
    }
    transaction.update(ref, changes)
  })
  return ref.id
}

export function archivePortfolioWork(work: PortfolioWork, database: Firestore = getFirebaseFirestore()) {
  const ref = doc(portfolioRef(database), work.id)
  return runTransaction(database, async (transaction) => {
    const current = await transaction.get(ref)
    if (!current.exists() || !work.updatedAt.isEqual(current.data().updatedAt)) throw conflict()
    updatePublicRevision(transaction, database)
    transaction.update(ref, { status: 'ARCHIVED', active: false, updatedAt: serverTimestamp() })
  })
}
