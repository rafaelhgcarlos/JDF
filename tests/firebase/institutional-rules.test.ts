import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { collection, doc, getDocFromServer, getDocs, limit, orderBy, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore'
import { expect, it } from 'vitest'
import { CONTENT_STATUS } from '@/lib/firebase'
import { contents, fixtureDate, institutionalCollections, newContent, publishedQuery, rulesSuite, storedContent } from './rules-fixtures'

const suite = rulesSuite()

it.each(institutionalCollections)('lê %s publicado com os filtros exigidos, mesmo sem settings/public', async (path) => {
  const data = contents[path]
  await suite.seed({
    [`${path}/publicado`]: storedContent(data),
    [`${path}/rascunho`]: storedContent({ ...data, status: CONTENT_STATUS.DRAFT }),
    [`${path}/arquivado`]: storedContent({ ...data, status: CONTENT_STATUS.ARCHIVED }),
    [`${path}/desativado`]: storedContent({ ...data, active: false }),
    [`${path}/status-invalido`]: storedContent({ ...data, status: 'INVALIDO' }),
    [`${path}/sem-status`]: { ...data, active: true, createdAt: fixtureDate, updatedAt: fixtureDate },
  })

  for (const database of [suite.visitor(), suite.user()]) {
    const visibility = 'authorized' in data ? [where('authorized', '==', true)] : []
    const sort = path === 'banners' ? [orderBy('order')] : path === 'services' ? [orderBy('name')] : []
    expect((await assertSucceeds(getDocs(publishedQuery(database, path, ...visibility, ...sort)))).docs.map(({ id }) => id)).toEqual(['publicado'])
    expect((await assertSucceeds(getDocFromServer(doc(database, path, 'publicado')))).exists()).toBe(true)
    for (const id of ['rascunho', 'arquivado', 'desativado', 'status-invalido', 'sem-status']) {
      await assertFails(getDocFromServer(doc(database, path, id)))
    }
    await assertFails(getDocs(query(collection(database, path), limit(25))))
    await assertFails(setDoc(doc(database, path, 'novo'), newContent(data)))
  }
})

it.each(['portfolio', 'testimonials'] as const)('restringe %s à autorização explícita e aplica sua revogação', async (path) => {
  const data = contents[path]
  const { authorized, ...withoutAuthorization } = data
  await suite.seed({
    [`${path}/publicado`]: storedContent({ ...withoutAuthorization, authorized }),
    [`${path}/sem-consentimento`]: storedContent(withoutAuthorization),
    [`${path}/consentimento-invalido`]: storedContent({ ...withoutAuthorization, authorized: 'true' }),
  })
  await suite.seedAdmin()
  const visitor = suite.visitor()
  const publicRef = doc(visitor, path, 'publicado')
  const publicList = publishedQuery(visitor, path, where('authorized', '==', true))
  await assertSucceeds(getDocFromServer(publicRef))
  await assertFails(getDocFromServer(doc(visitor, path, 'sem-consentimento')))
  await assertFails(getDocFromServer(doc(visitor, path, 'consentimento-invalido')))
  await assertFails(getDocs(publishedQuery(visitor, path)))

  await assertSucceeds(updateDoc(doc(suite.admin(), path, 'publicado'), { authorized: false, updatedAt: serverTimestamp() }))

  await assertFails(getDocFromServer(publicRef))
  expect((await assertSucceeds(getDocs(publicList))).empty).toBe(true)
})

it('bloqueia uma seção desativada sem fechar as outras ou impedir a leitura administrativa', async () => {
  await suite.seed({
    'settings/public': { catalogEnabled: false, sections: { services: false } },
    'services/ficticio': storedContent(contents.services),
    'banners/ficticio': storedContent(contents.banners),
  })
  await suite.seedAdmin()
  const visitor = suite.visitor()
  await assertFails(getDocFromServer(doc(visitor, 'services/ficticio')))
  await assertFails(getDocs(publishedQuery(visitor, 'services')))
  await assertSucceeds(getDocs(publishedQuery(visitor, 'banners')))
  await assertSucceeds(getDocFromServer(doc(suite.admin(), 'services/ficticio')))
  await assertSucceeds(getDocs(collection(suite.admin(), 'services')))
})
