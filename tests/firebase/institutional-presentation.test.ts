import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { collection, doc, getDocFromServer, getDocs, serverTimestamp, setDoc } from 'firebase/firestore'
import type { Firestore } from 'firebase/firestore'
import { expect, it } from 'vitest'
import { rulesSuite, adminUid } from './rules-fixtures'
import { emptyInstitutional } from '@/modules/institutional/institutional-model'
import { InstitutionalConflict, readInstitutional, saveInstitutional } from '@/modules/institutional/institutional-store'

const suite = rulesSuite()

it('isola rascunho e publica atomicamente uma revisão institucional válida', async () => {
  await suite.seedAdmin()
  const admin = suite.admin() as unknown as Firestore
  const visitor = suite.visitor() as unknown as Firestore
  const user = suite.user() as unknown as Firestore
  const content = emptyInstitutional()
  content.sections.company.body = 'Apresentação fictícia em rascunho.'
  // Exercita as nove imagens para verificar o limite de expressões das regras.
  for (const id of content.order) content.sections[id].image = { url: 'https://example.test/foto.webp', id, width: 800, height: 600, alt: 'Fotografia fictícia' }
  await expect(saveInstitutional(content, null, false, visitor)).rejects.toBeTruthy()
  const draft = await assertSucceeds(saveInstitutional(content, null, false, admin))
  await assertFails(getDocFromServer(doc(visitor, 'institutional/draft/parts/identity')))
  await assertFails(getDocFromServer(doc(user, 'institutional/draft/parts/identity')))
  await assertFails(readInstitutional('draft', visitor))
  expect(await readInstitutional('public', visitor)).toBeNull()
  expect(await readInstitutional('draft', admin)).toEqual(draft)
  const published = await assertSucceeds(saveInstitutional(content, draft.revision, true, admin))
  expect(await readInstitutional('public', visitor)).toEqual(published)
  content.sections.company.body = 'Nova revisão fictícia.'
  await assertSucceeds(saveInstitutional(content, published.revision, false, admin))
  expect((await readInstitutional('public', visitor))?.content.sections.company.body).toBe('Apresentação fictícia em rascunho.')
  await expect(saveInstitutional(content, published.revision, true, admin)).rejects.toBeInstanceOf(InstitutionalConflict)
  await assertFails(getDocs(collection(visitor, 'institutional')))
  await assertFails(getDocFromServer(doc(visitor, 'institutional/private/parts/identity')))
  await suite.seed({ [`admins/${adminUid}`]: { role: 'ADMIN', active: false } })
  await assertFails(getDocFromServer(doc(admin, 'institutional/draft/parts/identity')))
})

it('rejeita campos internos, ordem inválida, imagens inválidas e documentos adicionais', async () => {
  await suite.seedAdmin()
  const admin = suite.admin() as unknown as Firestore
  const content = emptyInstitutional()
  const sections = { cover: content.sections.cover, company: content.sections.company, offer: content.sections.offer }
  const base = { order: content.order, sections, revision: 'ficticia', createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
  const target = doc(admin, 'institutional/public/parts/identity')
  await assertFails(setDoc(target, { ...base, privateKey: 'ficticia' }))
  await assertFails(setDoc(target, { ...base, order: Array(9).fill('cover') }))
  await assertFails(setDoc(target, { ...base, sections: { ...sections, cover: { ...sections.cover, image: { url: 'javascript:alert(1)' } } } }))
  await assertFails(setDoc(doc(admin, 'institutional/public/parts/other'), base))
  await assertSucceeds(setDoc(target, base))
})
