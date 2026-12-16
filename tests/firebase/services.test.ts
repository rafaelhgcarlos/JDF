import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { collection, doc, getDocFromServer, getDocsFromServer, setDoc } from 'firebase/firestore'
import type { Firestore } from 'firebase/firestore'
import { expect, it } from 'vitest'
import { saveService, serviceFields } from '@/modules/services/service-store'
import type { Service } from '@/modules/services/service-store'
import { contents, newContent, publishedQuery, rulesSuite, storedContent } from './rules-fixtures'

const suite = rulesSuite()
const fields = { ...serviceFields(), name: 'Serviço fictício', slug: 'servico-ficticio' }
const adminDatabase = () => collection(suite.admin(), 'services').firestore

async function read(database: Firestore, id: string) {
  const snapshot = await getDocFromServer(doc(database, 'services', id))
  return { ...snapshot.data(), id } as Service
}

it('publica, arquiva e restaura sem expor rascunhos ou registros arquivados ao visitante', async () => {
  await suite.seedAdmin()
  const administrator = adminDatabase()
  const visitor = suite.visitor()
  const id = await saveService(fields, 'DRAFT', undefined, administrator)
  const publicRef = doc(visitor, 'services', id)
  const publicList = publishedQuery(visitor, 'services')
  await assertFails(getDocFromServer(publicRef))

  const draft = await read(administrator, id)
  await saveService({ ...fields, summary: 'Resumo editado' }, 'PUBLISHED', draft, administrator)
  expect((await assertSucceeds(getDocFromServer(publicRef))).data()?.summary).toBe('Resumo editado')
  expect((await getDocsFromServer(publicList)).size).toBe(1)

  const published = await read(administrator, id)
  await saveService(serviceFields(published), 'ARCHIVED', published, administrator)
  await assertFails(getDocFromServer(publicRef))
  expect((await getDocsFromServer(publicList)).empty).toBe(true)
  const archived = await read(administrator, id)
  await saveService(serviceFields(archived), 'DRAFT', archived, administrator)
  expect((await read(administrator, id)).status).toBe('DRAFT')
  await assertFails(getDocFromServer(publicRef))
})

it('rejeita slug concorrente, edição desatualizada e escrita sem reserva', async () => {
  await suite.seedAdmin()
  const database = adminDatabase()
  const results = await Promise.allSettled([
    saveService(fields, 'DRAFT', undefined, database),
    saveService(fields, 'DRAFT', undefined, adminDatabase()),
  ])
  const winners = results.filter((result) => result.status === 'fulfilled')
  expect(winners).toHaveLength(1)
  expect(results.find((result) => result.status === 'rejected')).toMatchObject({ reason: { message: expect.stringMatching(/já está em uso/) } })
  const original = await read(database, winners[0]!.value)
  await saveService({ ...fields, slug: 'novo-endereco' }, 'DRAFT', original, database)
  await expect(saveService(fields, 'DRAFT', original, database)).rejects.toThrow(/outra sessão/)
  await saveService(fields, 'DRAFT', undefined, database)
  await assertFails(setDoc(doc(database, 'services', 'sem-reserva'), newContent({ ...fields, slug: 'nao-reservado' })))
  await assertFails(getDocFromServer(doc(suite.visitor(), 'serviceSlugs', fields.slug)))
})

it('respeita serviços anteriores sem reserva e associa seu slug na primeira edição', async () => {
  await suite.seedAdmin()
  await suite.seed({ 'services/legado': storedContent(contents.services) })
  const database = adminDatabase()
  const original = await read(database, 'legado')
  await expect(saveService(serviceFields(original), 'DRAFT', undefined, database)).rejects.toThrow(/já está em uso/)
  await saveService(serviceFields(original), 'ARCHIVED', original, database)
  expect((await getDocFromServer(doc(database, 'serviceSlugs', original.slug))).data()).toEqual({ serviceId: original.id })
})
