import { assertFails } from '@firebase/rules-unit-testing'
import { collection, doc, getDocFromServer, runTransaction, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore'
import { expect, it } from 'vitest'
import { deleteItem, inUse, InUse, listCatalog, reorder, saveItem, writeProductLinks } from '@/modules/catalog/classification-store'
import { fieldsOf } from '@/modules/catalog/classification-model'
import { adminRecord, adminUid, newContent, rulesSuite, storedContent } from './rules-fixtures'

const suite = rulesSuite()
const db = () => collection(suite.admin(), 'categories').firestore
const fields = { name: 'Iluminação fictícia', slug: 'luzes', visible: true, image: null }
const photo = { id: 'foto', url: 'https://example.test/foto.png', width: 300, height: 100, alt: 'Logo fictício' }

it.each(['categories', 'brands'] as const)('mantém identidade, imagens, ordem e visibilidade em %s', async kind => {
  await suite.seedAdmin()
  const database = db()
  const read = () => listCatalog(kind, database)
  const id = await saveItem(await read(), { ...fields, image: photo }, undefined, database)
  const first = await read()
  expect(first.items[0]).toMatchObject({ id, image: photo, status: 'PUBLISHED', active: true, order: 0 })
  await assertFails(getDocFromServer(doc(suite.visitor(), kind, id)))
  await suite.seed({ 'settings/public': { catalogEnabled: true } })
  expect((await getDocFromServer(doc(suite.visitor(), kind, id))).exists()).toBe(true)
  await expect(saveItem(first, { ...fields, slug: 'outro', name: ' ILUMINACAO   FICTICIA ' }, undefined, database)).rejects.toThrow('nome')
  await expect(saveItem(first, { ...fields, name: 'Outra' }, undefined, database)).rejects.toThrow('slug')
  const second = await saveItem(first, { ...fields, name: 'Outra', slug: 'outra' }, undefined, database)
  await expect(reorder(first, first.items, database)).resolves.toBeUndefined()
  const current = await read()
  await reorder(current, [...current.items].reverse(), database)
  const sorted = await read()
  expect(sorted.items.map(item => item.id)).toEqual([second, id])
  await expect(saveItem(current, fields, current.items[0], database)).rejects.toThrow('outra sessão')
  await saveItem(sorted, { ...fields, slug: 'luzes-novas', visible: false }, sorted.items[1], database)
  const hidden = await read()
  expect(hidden.items[1]).toMatchObject({ id, status: 'DRAFT', active: false, slug: 'luzes-novas' })
  expect(hidden.items[1]?.image).toBeUndefined()
  expect((await getDocFromServer(doc(database, 'catalogSlugs', kind, 'keys', 'luzes'))).exists()).toBe(false)
  await assertFails(getDocFromServer(doc(suite.visitor(), kind, id)))
  await deleteItem(hidden, hidden.items[1]!, database)
  expect((await read()).items.map(item => item.id)).toEqual([second])
})

it('recusa duplicidade simultânea e impede alterações por administrador revogado', async () => {
  await suite.seedAdmin()
  const before = await listCatalog('brands', db())
  const attempts = await Promise.allSettled([saveItem(before, fields, undefined, db()),
    saveItem(before, { ...fields, slug: 'teste' }, undefined, db())])
  expect(attempts.filter(result => result.status === 'fulfilled')).toHaveLength(1)
  const latest = await listCatalog('brands', db())
  await suite.seed({ ['admins/' + adminUid]: { ...adminRecord, active: false } })
  await assertFails(saveItem(latest, { ...fields, visible: false }, latest.items[0], db()))
  await assertFails(listCatalog('brands', db()))
})

it.each(['DRAFT', 'ARCHIVED', 'PUBLISHED'])('protege vínculos de produtos %s inclusive em escritas diretas', async status => {
  await suite.seedAdmin()
  const database = db()
  const categoryId = await saveItem(await listCatalog('categories', database), fields, undefined, database)
  const brandId = await saveItem(await listCatalog('brands', database), fields, undefined, database)
  const product = doc(database, 'products/ficticio')
  const links = { categoryId, brandId }
  const data = newContent({ name: 'Produto fictício', slug: 'ficticio', status, active: status === 'PUBLISHED', ...links })
  await assertFails(setDoc(product, data))
  await runTransaction(database, async tx => {
    tx.set(product, data)
    writeProductLinks(tx, database, product.id, {}, links)
  })
  for (const kind of ['categories', 'brands'] as const) {
    const catalog = await listCatalog(kind, database)
    const item = catalog.items[0]!
    expect(await inUse(kind, item.id, database)).toBe(true)
    await expect(deleteItem(catalog, item, database)).rejects.toBeInstanceOf(InUse)
    const batch = writeBatch(database)
    batch.set(doc(database, 'catalogState', kind), { updatedAt: serverTimestamp() })
    batch.delete(doc(database, 'catalogSlugs', kind, 'keys', item.slug))
    batch.delete(doc(database, 'catalogUsage', kind, 'items', item.id))
    batch.delete(doc(database, kind, item.id))
    await assertFails(batch.commit())
    await saveItem(catalog, { ...fieldsOf(item), visible: false }, item, database)
  }
  expect((await getDocFromServer(product)).data()).toMatchObject(links)
  await assertFails(setDoc(doc(database, 'catalogUsage', 'brands', 'items', brandId), { productId: product.id, products: {} }))
})

it('bloqueia um vínculo legado e mantém o registro antigo editável', async () => {
  await suite.seedAdmin()
  await suite.seed({ 'categories/antiga': storedContent({ name: 'Antiga', slug: 'antiga' }),
    'products/legado': storedContent({ categoryId: 'antiga', status: 'ARCHIVED' }) })
  const catalog = await listCatalog('categories', db())
  const item = catalog.items[0]!
  await expect(deleteItem(catalog, item, db())).rejects.toBeInstanceOf(InUse)
  await saveItem(catalog, { ...fieldsOf(item), visible: false }, item, db())
  expect((await listCatalog('categories', db())).items[0]).toMatchObject({ id: 'antiga', active: false })
})

it('não deixa produto órfão quando o vínculo e a exclusão são concorrentes', async () => {
  await suite.seedAdmin()
  const database = db()
  const categoryId = await saveItem(await listCatalog('categories', database), fields, undefined, database)
  const catalog = await listCatalog('categories', database)
  const product = doc(database, 'products/concorrente')
  const results = await Promise.allSettled([
    deleteItem(catalog, catalog.items[0]!, database),
    runTransaction(database, async tx => {
      tx.set(product, newContent({ name: 'Concorrente', slug: 'concorrente', categoryId }))
      writeProductLinks(tx, database, product.id, {}, { categoryId })
    }),
  ])
  expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1)
  const linked = await getDocFromServer(product)
  const category = await getDocFromServer(doc(database, 'categories', categoryId))
  expect(linked.exists()).toBe(category.exists())
})

it('libera a exclusão quando o produto troca de categoria na mesma transação', async () => {
  await suite.seedAdmin()
  const database = db()
  const read = () => listCatalog('categories', database)
  const first = await saveItem(await read(), fields, undefined, database)
  const next = await saveItem(await read(), { ...fields, name: 'Outra', slug: 'outra' }, undefined, database)
  const product = doc(database, 'products/ficticio')
  await runTransaction(database, async tx => {
    tx.set(product, newContent({ name: 'Produto', slug: 'produto', categoryId: first }))
    writeProductLinks(tx, database, product.id, {}, { categoryId: first })
  })
  await runTransaction(database, async tx => {
    tx.update(product, { categoryId: next, updatedAt: serverTimestamp() })
    writeProductLinks(tx, database, product.id, { categoryId: first }, { categoryId: next })
  })
  const catalog = await read()
  await deleteItem(catalog, catalog.items[0]!, database)
  expect((await read()).items.map(item => item.id)).toEqual([next])
})
