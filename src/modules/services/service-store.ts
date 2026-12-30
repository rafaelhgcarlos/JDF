import { updatePublicRevision } from '@/lib/firebase/public-revision'
import {
  collection, doc, getDocFromServer, getDocsFromServer, limit, query, runTransaction, serverTimestamp, where,
} from 'firebase/firestore'
import type { Firestore } from 'firebase/firestore'
import { FIRESTORE_COLLECTIONS, getFirebaseFirestore } from '@/lib/firebase'
import type { ContentStatus, PublicImage, ServiceDocument } from '@/types/firebase'

export type Service = ServiceDocument & { id: string }
export type ServiceFields = {
  name: string
  slug: string
  summary: string
  description: string
  images: PublicImage[]
  featured: boolean
}

export const serviceLimits = { name: 120, slug: 120, summary: 500, description: 8000, images: 4 }
const slugCollection = 'serviceSlugs'

export function serviceSlug(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, serviceLimits.slug).replace(/-$/, '')
}

export function serviceFields(service?: Service): ServiceFields {
  return {
    name: service?.name ?? '', slug: service?.slug ?? '', summary: service?.summary ?? '',
    description: service?.description ?? '', images: service?.images ?? [], featured: service?.featured ?? false,
  }
}

export async function listServices() {
  const snapshot = await getDocsFromServer(collection(getFirebaseFirestore(), FIRESTORE_COLLECTIONS.SERVICES))
  return snapshot.docs.map((item) => ({ ...item.data() as ServiceDocument, id: item.id }))
    .sort((a, b) => b.updatedAt.toMillis() - a.updatedAt.toMillis())
}

export async function getService(id: string) {
  const snapshot = await getDocFromServer(doc(getFirebaseFirestore(), FIRESTORE_COLLECTIONS.SERVICES, id))
  return snapshot.exists() ? { ...snapshot.data() as ServiceDocument, id } : null
}

export class ServiceSaveError extends Error {}

export async function saveService(
  fields: ServiceFields, status: ContentStatus, previous?: Service, database: Firestore = getFirebaseFirestore(),
) {
  const data = { ...fields, name: fields.name.trim(), summary: fields.summary.trim(), description: fields.description.trim() }
  if (!data.name || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(data.slug)) {
    throw new ServiceSaveError('Informe um nome e um endereço com letras minúsculas, números ou hífens.')
  }
  if (Object.entries(serviceLimits).some(([key, max]) => data[key as keyof typeof serviceLimits].length > max)) {
    throw new ServiceSaveError('Confira os limites dos campos e da galeria.')
  }
  const services = collection(database, FIRESTORE_COLLECTIONS.SERVICES)
  const service = previous ? doc(services, previous.id) : doc(services)
  const reservation = doc(database, slugCollection, data.slug)
  // Serviços de versões anteriores podem existir sem uma reserva.
  const legacy = await getDocsFromServer(query(services, where('slug', '==', data.slug), limit(2)))
  const duplicate = new ServiceSaveError('Este endereço já está em uso. Escolha outro slug.')
  if (legacy.docs.some((item) => item.id !== service.id)) throw duplicate

  await runTransaction(database, async (transaction) => {
    const owner = await transaction.get(reservation)
    if (owner.exists() && owner.data().serviceId !== service.id) throw duplicate
    const current = previous ? await transaction.get(service) : null
    if (previous && (!current?.exists() || !previous.updatedAt.isEqual(current.data().updatedAt))) {
      throw new ServiceSaveError('Este serviço foi alterado em outra sessão. Copie suas alterações antes de recarregar.')
    }
    const oldReservation = previous && previous.slug !== data.slug
      ? doc(database, slugCollection, previous.slug) : null
    const oldOwner = oldReservation ? await transaction.get(oldReservation) : null

    if (status === 'PUBLISHED' || previous?.status === 'PUBLISHED') updatePublicRevision(transaction, database)
    if (!owner.exists()) transaction.set(reservation, { serviceId: service.id })
    if (oldReservation && oldOwner?.data()?.serviceId === service.id) transaction.delete(oldReservation)
    const changes = { ...data, status, active: status === 'PUBLISHED', updatedAt: serverTimestamp() }
    if (previous) transaction.update(service, changes)
    else transaction.set(service, { ...changes, createdAt: serverTimestamp() })
  })
  return service.id
}
