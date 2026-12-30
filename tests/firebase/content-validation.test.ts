import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { deleteDoc, deleteField, doc, getDocFromServer, serverTimestamp, setDoc, Timestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { expect, it } from 'vitest'
import { CONTENT_STATUS } from '@/lib/firebase'
import { adminRecord, catalogCollections, contents, fixtureDate, institutionalCollections, newContent, rulesSuite, storedContent } from './rules-fixtures'

const suite = rulesSuite()
const standaloneProduct = { name: contents.products.name, slug: contents.products.slug, featured: true }
const image = { url: 'https://example.test/imagem.webp', id: 'imagem-ficticia', width: 320, height: 180, alt: 'Imagem fictícia' }

it.each([...catalogCollections, ...institutionalCollections])('valida criação, edição e exclusão em %s', async (path) => {
  await suite.seedAdmin()
  if (path === 'portfolio') await suite.seed({ 'services/servico-ficticio': storedContent(contents.services) })
  const ref = doc(suite.admin(), path, 'ficticio')
  const batch = writeBatch(ref.firestore)
  batch.set(ref, newContent(path === 'products' ? standaloneProduct : contents[path]))
  if (path === 'categories' || path === 'brands') {
    batch.set(doc(ref.firestore, 'catalogState', path), { updatedAt: serverTimestamp() })
    batch.set(doc(ref.firestore, 'catalogSlugs', path, 'keys', contents[path].slug), { id: ref.id })
  }
  if (path === 'services') batch.set(doc(ref.firestore, 'serviceSlugs', contents.services.slug), { serviceId: ref.id })
  await assertSucceeds(batch.commit())
  const created = (await getDocFromServer(ref)).data()
  expect(created?.createdAt).toBeInstanceOf(Timestamp)
  expect(created?.updatedAt).toEqual(created?.createdAt)

  const publish = writeBatch(ref.firestore)
  publish.update(ref, { status: CONTENT_STATUS.PUBLISHED, active: true, updatedAt: serverTimestamp() })
  if (path === 'categories' || path === 'brands') publish.set(doc(ref.firestore, 'catalogState', path), { updatedAt: serverTimestamp() })
  await assertSucceeds(publish.commit())
  expect((await getDocFromServer(ref)).data()?.createdAt).toEqual(created?.createdAt)

  if (path === 'portfolio' || path === 'banners' || path === 'promotions' || path === 'testimonials') {
    await assertSucceeds(deleteDoc(ref))
  } else {
    await assertFails(deleteDoc(ref))
  }
})

it.each([
  ['estado de publicação inválido', { status: 'INVALIDO' }],
  ['booleano inválido', { active: 1 }],
  ['slug inválido', { slug: '../ficticio' }],
  ['título acima do limite', { name: 'a'.repeat(121) }],
  ['preço negativo', { priceCents: -1 }],
  ['preço fracionário', { priceCents: 19.5 }],
  ['preço textual', { priceCents: '1200' }],
  ['preço fora da faixa inteira segura', { priceCents: Number.MAX_SAFE_INTEGER + 1 }],
  ['imagem com dados privados', { images: [{ ...image, internal: true }] }],
  ['última imagem malformada', { images: [...Array.from({ length: 3 }, () => image), { ...image, width: 0 }] }],
  ['galeria acima do limite', { images: Array.from({ length: 5 }, () => image) }],
  ['campo interno na raiz', { internalNotes: 'ficticio' }],
  ['createdAt fornecido pelo cliente', { createdAt: fixtureDate }],
] as const)('rejeita produto com %s', async (_scenario, fields) => {
  await suite.seedAdmin()
  await assertFails(setDoc(doc(suite.admin(), 'products/ficticio'), newContent({ ...standaloneProduct, ...fields })))
})

it('permite produto sem preço ou com zero centavos e uma galeria dentro do limite', async () => {
  await suite.seedAdmin()
  const database = suite.admin()
  await assertSucceeds(setDoc(doc(database, 'products/sem-preco'), newContent(standaloneProduct)))
  const full = doc(database, 'products/com-preco')
  const images = Array.from({ length: 4 }, () => image)
  await assertSucceeds(setDoc(full, newContent({
    ...standaloneProduct, reference: 'REF-FICTICIA', unit: 'un', description: 'Descrição fictícia',
    specifications: 'Especificações de teste', available: true, priceCents: 0, images,
  })))
  await assertSucceeds(updateDoc(full, { priceCents: 1200, updatedAt: serverTimestamp() }))
})

it('rejeita ausência de campo obrigatório, remoção de campo e alteração de datas protegidas', async () => {
  await suite.seedAdmin()
  await suite.seed({ 'services/ficticio': storedContent(contents.services) })
  const database = suite.admin()
  await assertFails(setDoc(doc(database, 'services/sem-slug'), newContent({ name: 'Fictício' })))
  const service = doc(database, 'services/ficticio')
  await assertFails(updateDoc(service, { slug: deleteField(), updatedAt: serverTimestamp() }))
  await assertFails(updateDoc(service, { createdAt: serverTimestamp(), updatedAt: serverTimestamp() }))
  await assertFails(updateDoc(service, { name: 'Outro fictício' }))
  await assertFails(updateDoc(service, { name: 'Outro fictício', updatedAt: fixtureDate }))
})

it.each([
  ['categories', { order: -1 }],
  ['brands', { image: { ...image, url: 'javascript:alert(1)' } }],
  ['services', { summary: 100 }],
  ['portfolio', { authorized: 'true' }],
  ['banners', { destination: '//example.test' }],
  ['banners', { startsAt: fixtureDate }],
  ['promotions', { endsAt: contents.promotions.startsAt }],
  ['promotions', { priceCents: -1 }],
  ['testimonials', { text: '', customerEmail: 'ficticio@example.test' }],
] as const)('rejeita dados inválidos específicos de %s', async (path, fields) => {
  await suite.seedAdmin()
  const database = suite.admin()
  const batch = writeBatch(database)
  batch.set(doc(database, path, 'ficticio'), newContent({ ...contents[path], ...fields }))
  if (path === 'services') batch.set(doc(database, 'serviceSlugs', contents.services.slug), { serviceId: 'ficticio' })
  await assertFails(batch.commit())
})

it('aceita lote válido e rejeita por inteiro um lote com escrita inválida ou tentativa de elevação', async () => {
  await suite.seedAdmin()
  const administrator = suite.admin()
  const valid = writeBatch(administrator)
  valid.set(doc(administrator, 'services/valido'), newContent(contents.services))
  valid.set(doc(administrator, 'serviceSlugs', contents.services.slug), { serviceId: 'valido' })
  valid.set(doc(administrator, 'products/valido'), newContent(standaloneProduct))
  await assertSucceeds(valid.commit())

  const blockedRef = doc(administrator, 'services/nao-gravado')
  const invalid = writeBatch(administrator)
  invalid.set(blockedRef, newContent(contents.services))
  invalid.set(doc(administrator, 'products/invalido'), newContent({ ...standaloneProduct, priceCents: -1 }))
  await assertFails(invalid.commit())
  expect((await assertSucceeds(getDocFromServer(blockedRef))).exists()).toBe(false)

  const uid = 'candidato-a-admin'
  const candidate = suite.user(uid)
  const privilege = doc(candidate, 'admins', uid)
  const escalation = writeBatch(candidate)
  escalation.set(privilege, adminRecord)
  escalation.set(doc(candidate, 'services/invalido'), newContent(contents.services))
  await assertFails(escalation.commit())
  expect((await assertSucceeds(getDocFromServer(privilege))).exists()).toBe(false)
})
