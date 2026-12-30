import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { collection, doc, getDocFromServer, getDocs, limit, orderBy, query, serverTimestamp, setDoc, startAfter, where, writeBatch } from 'firebase/firestore'
import { expect, it } from 'vitest'
import { CONTENT_STATUS } from '@/lib/firebase'
import { catalogCollections, contents, fixtureDate, newContent, publishedQuery, rulesSuite, storedContent } from './rules-fixtures'

const suite = rulesSuite()

it.each(catalogCollections)('abre %s por ID e por consulta só quando o catálogo está habilitado', async (path) => {
  const data = contents[path]
  await suite.seed({
    'settings/public': { catalogEnabled: true, createdAt: fixtureDate, updatedAt: fixtureDate },
    [`${path}/publicado`]: storedContent(data),
    [`${path}/rascunho`]: storedContent({ ...data, status: CONTENT_STATUS.DRAFT }),
  })
  await suite.seedAdmin()

  const sort = path === 'categories' || path === 'brands' ? [orderBy('order')] : []
  for (const database of [suite.visitor(), suite.user()]) {
    expect((await assertSucceeds(getDocFromServer(doc(database, path, 'publicado')))).exists()).toBe(true)
    await assertFails(getDocFromServer(doc(database, path, 'rascunho')))
    expect((await assertSucceeds(getDocs(publishedQuery(database, path, ...sort)))).docs.map(({ id }) => id)).toEqual(['publicado'])
    await assertFails(getDocs(query(collection(database, path), limit(25))))
    await assertFails(setDoc(doc(database, path, 'novo'), newContent(data)))
  }

  const administrator = suite.admin()
  await assertSucceeds(setDoc(doc(administrator, 'settings/public'), { catalogEnabled: false, updatedAt: serverTimestamp() }, { merge: true }))

  for (const database of [suite.visitor(), suite.user()]) {
    await assertFails(getDocFromServer(doc(database, path, 'publicado')))
    await assertFails(getDocs(publishedQuery(database, path)))
  }
  await assertSucceeds(getDocs(collection(administrator, path)))
  await assertSucceeds(getDocFromServer(doc(administrator, path, 'publicado')))
  const batch = writeBatch(administrator)
  if (path === 'categories' || path === 'brands') {
    batch.set(doc(administrator, 'catalogState', path), { updatedAt: serverTimestamp() })
    batch.set(doc(administrator, 'catalogSlugs', path, 'keys', contents[path].slug), { id: 'novo' })
  }
  batch.set(doc(administrator, path, 'novo'), newContent(path === 'products' ? { name: contents.products.name, slug: contents.products.slug } : data))
  await assertSucceeds(batch.commit())
})

it.each([
  ['sem documento', null],
  ['sem o campo', {}],
  ['campo não booleano', { catalogEnabled: 'true' }],
] as const)('mantém o catálogo fechado %s', async (_scenario, settings) => {
  for (const path of catalogCollections) await suite.seed({ [`${path}/publicado`]: storedContent(contents[path]) })
  if (settings) await suite.seed({ 'settings/public': settings })

  const visitor = suite.visitor()
  for (const path of catalogCollections) {
    await assertFails(getDocFromServer(doc(visitor, path, 'publicado')))
    await assertFails(getDocs(publishedQuery(visitor, path)))
  }
})

it('exige status, ativo e limite nas consultas públicas mesmo quando só existem publicados', async () => {
  await suite.seed({ 'settings/public': { catalogEnabled: true }, 'products/publicado': storedContent(contents.products) })
  const visitor = suite.visitor()
  const products = collection(visitor, 'products')
  const published = where('status', '==', 'PUBLISHED')
  const active = where('active', '==', true)

  await assertFails(getDocs(query(products, published, limit(25))))
  await assertFails(getDocs(query(products, active, limit(25))))
  await assertFails(getDocs(query(products, published, active)))
  await assertFails(getDocs(query(products, published, active, limit(51))))
  await assertFails(getDocs(query(products, where('status', 'in', ['PUBLISHED', 'DRAFT']), active, limit(25))))
  await assertSucceeds(getDocs(query(products, published, active, limit(50))))
})

it('permite as ordenações, filtros e cursores versionados do catálogo', async () => {
  const data = contents.products
  await suite.seed({
    'settings/public': { catalogEnabled: true },
    'products/a': storedContent({ ...data, name: 'A fictício', available: false }),
    'products/b': storedContent({ ...data, name: 'B fictício', featured: false }),
    'products/c': storedContent({ ...data, name: 'C fictício', categoryId: 'outra-categoria', brandId: 'outra-marca' }),
    'promotions/ficticia': storedContent(contents.promotions),
  })
  const visitor = suite.visitor()
  const category = where('categoryId', '==', data.categoryId)
  const brand = where('brandId', '==', data.brandId)
  const order = orderBy('name')

  for (const filters of [[category], [brand], [category, brand]]) {
    expect((await assertSucceeds(getDocs(publishedQuery(visitor, 'products', ...filters, order)))).docs.map(({ id }) => id)).toEqual(['a', 'b'])
  }
  expect((await assertSucceeds(getDocs(publishedQuery(visitor, 'products', where('featured', '==', true), order)))).docs.map(({ id }) => id)).toEqual(['a', 'c'])
  const first = await assertSucceeds(getDocs(query(publishedQuery(visitor, 'products', order), limit(1))))
  const cursor = first.docs[0]
  if (!cursor) throw new Error('A primeira página deve conter um produto.')
  expect(cursor.id).toBe('a')
  expect((await assertSucceeds(getDocs(publishedQuery(visitor, 'products', order, startAfter(cursor))))).docs.map(({ id }) => id)).toEqual(['b', 'c'])
  const details = query(publishedQuery(visitor, 'products', where('slug', '==', data.slug)), limit(1))
  expect((await assertSucceeds(getDocs(details))).size).toBe(1)
  await assertSucceeds(getDocs(publishedQuery(visitor, 'promotions', where('productId', '==', contents.promotions.productId))))
})
