import {
  collection, deleteField, doc, getDocFromServer, getDocsFromServer, limit, query,
  runTransaction, serverTimestamp, where,
} from 'firebase/firestore'
import type { Firestore, Timestamp, Transaction } from 'firebase/firestore'
import { getFirebaseFirestore } from '@/lib/firebase'
import { updatePublicRevision } from '@/lib/firebase/public-revision'
import { indexCatalog, validate, visible } from './classification-model'
import type { Fields, Item, Kind } from './classification-model'

export type Catalog = { kind: Kind; items: Item[]; revision?: Timestamp }
export class CatalogError extends Error {}
export class InUse extends CatalogError {}
const conflict = () => new CatalogError('A lista mudou em outra sessão. Atualize a página antes de salvar.')
const linked = () => new InUse('Há produtos vinculados. Oculte o registro para preservar os vínculos.')

export async function listCatalog(kind: Kind, db = getFirebaseFirestore()): Promise<Catalog> {
  // A revisão precede a leitura da lista. Uma edição intermediária invalida a gravação.
  const state = await getDocFromServer(doc(db, 'catalogState', kind))
  const snapshot = await getDocsFromServer(collection(db, kind))
  const items = snapshot.docs.map(item => ({ ...item.data(), id: item.id }) as Item)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name, 'pt-BR') || a.id.localeCompare(b.id))
  return { kind, items, revision: state.data()?.updatedAt }
}

async function begin(transaction: Transaction, db: Firestore, catalog: Catalog) {
  const state = doc(db, 'catalogState', catalog.kind)
  const current = await transaction.get(state)
  if (current.exists() ? !catalog.revision?.isEqual(current.data().updatedAt) : catalog.revision) throw conflict()
  return () => transaction.set(state, { updatedAt: serverTimestamp() })
}

function slugRef(db: Firestore, kind: Kind, slug: string) {
  return doc(db, 'catalogSlugs', kind, 'keys', slug)
}

export async function saveItem(catalog: Catalog, fields: Fields, previous?: Item, db = getFirebaseFirestore()) {
  const { kind, items } = catalog
  const error = Object.values(validate(fields, indexCatalog(items), previous?.id))[0]
  if (error) throw new CatalogError(error)
  const ref = previous ? doc(db, kind, previous.id) : doc(collection(db, kind))
  const owner = slugRef(db, kind, fields.slug)
  const order = previous?.order ?? Math.min(Number.MAX_SAFE_INTEGER, items.reduce((max, item) => Math.max(max, item.order ?? 0), -1) + 1)
  const values = {
    name: fields.name.trim().replace(/\s+/g, ' '), slug: fields.slug, order,
    active: fields.visible, status: fields.visible ? 'PUBLISHED' : 'DRAFT', updatedAt: serverTimestamp(),
  }
  await runTransaction(db, async tx => {
    const commit = await begin(tx, db, catalog)
    const current = previous && await tx.get(ref)
    if (previous && (!current?.exists() || !previous.updatedAt.isEqual(current.data().updatedAt))) throw conflict()
    const claim = await tx.get(owner)
    if (claim.exists() && claim.data().id !== ref.id) throw new CatalogError('Esse slug já está em uso.')
    const old = previous && previous.slug !== fields.slug ? await tx.get(slugRef(db, kind, previous.slug)) : null
    commit()
    if (!claim.exists()) tx.set(owner, { id: ref.id })
    if (old?.data()?.id === ref.id) tx.delete(old.ref)
    if (previous) tx.update(ref, { ...values, image: fields.image ?? deleteField() })
    else tx.set(ref, { ...values, ...(fields.image && { image: fields.image }), createdAt: serverTimestamp() })
    if (kind === 'categories' && (fields.visible || previous && visible(previous))) updatePublicRevision(tx, db)
  })
  return ref.id
}

export async function reorder(catalog: Catalog, ordered: Item[], db = getFirebaseFirestore()) {
  const { kind, items } = catalog
  const ids = new Set(ordered.map(item => item.id))
  if (ids.size !== items.length || ordered.length !== items.length || items.some(item => !ids.has(item.id))) throw conflict()
  const changes = ordered.flatMap((item, order) => item.order === order ? [] : [{ item, order }])
  if (!changes.length) return
  if (changes.length > 498) throw new CatalogError('Mova menos registros por vez e salve a ordem em etapas.')
  await runTransaction(db, async tx => {
    const commit = await begin(tx, db, catalog)
    commit()
    for (const { item, order } of changes) tx.update(doc(db, kind, item.id), { order, updatedAt: serverTimestamp() })
    if (kind === 'categories' && changes.some(({ item }) => visible(item))) updatePublicRevision(tx, db)
  })
}

export async function inUse(kind: Kind, id: string, db = getFirebaseFirestore()) {
  const field = kind === 'categories' ? 'categoryId' : 'brandId'
  const products = query(collection(db, 'products'), where(field, '==', id), limit(1))
  return !(await getDocsFromServer(products)).empty
}

export async function deleteItem(catalog: Catalog, item: Item, db = getFirebaseFirestore()) {
  const { kind } = catalog
  // Inclui dados anteriores ao controle de vínculos, sem filtrar estado de publicação.
  if (await inUse(kind, item.id, db)) throw linked()
  await runTransaction(db, async tx => {
    const commit = await begin(tx, db, catalog)
    const ref = doc(db, kind, item.id)
    const [current, claim, usage] = await Promise.all([
      tx.get(ref), tx.get(slugRef(db, kind, item.slug)), tx.get(doc(db, 'catalogUsage', kind, 'items', item.id)),
    ])
    if (!current.exists() || !item.updatedAt.isEqual(current.data().updatedAt)) throw conflict()
    if (Object.keys(usage.data()?.products ?? {}).length) throw linked()
    commit()
    if (claim.data()?.id === item.id) tx.delete(claim.ref)
    if (usage.exists()) tx.delete(usage.ref)
    tx.delete(ref)
    if (kind === 'categories' && visible(item)) updatePublicRevision(tx, db)
  })
}

// Contrato para a US-022. A gravação do produto e as mudanças de vínculo devem
// estar na mesma transação. As regras validam a diferença de uma chave por vez.
export function writeProductLinks(tx: Transaction, db: Firestore, productId: string,
  before: { categoryId?: string; brandId?: string }, after: { categoryId?: string; brandId?: string }) {
  for (const [kind, field] of [['categories', 'categoryId'], ['brands', 'brandId']] as const) {
    if (before[field] === after[field]) continue
    const ref = (id: string) => doc(db, 'catalogUsage', kind, 'items', id)
    const oldId = before[field]
    const nextId = after[field]
    if (oldId) tx.set(ref(oldId), { productId, products: { [productId]: deleteField() } }, { merge: true })
    if (nextId) tx.set(ref(nextId), { productId, products: { [productId]: true } }, { merge: true })
  }
}
