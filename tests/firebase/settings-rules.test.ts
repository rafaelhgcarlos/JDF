import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDocFromServer, getDocs, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import type { Firestore } from 'firebase/firestore'
import { expect, it } from 'vitest'
import { readSettings, saveSettings, SettingsConflict } from '@/modules/company-settings/settings-store'
import { fixtureDate, rulesSuite, storedContent, contents } from './rules-fixtures'

const suite = rulesSuite()

function settings() {
  return { catalogEnabled: false, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
}

it('autoriza leitura pública somente do endereço fixo e escrita somente pelo administrador ativo', async () => {
  await suite.seedAdmin()
  await suite.seed({ 'settings/privado': { internal: true } })
  const administrator = suite.admin()
  const data = { ...settings(), name: 'Loja fictícia', sections: { services: false }, socialLinks: { instagram: 'https://example.test/jdf' } }
  const target = doc(administrator, 'settings/public')
  await assertSucceeds(setDoc(target, data))
  await assertSucceeds(updateDoc(target, { catalogEnabled: true, updatedAt: serverTimestamp() }))
  await assertFails(updateDoc(target, { createdAt: fixtureDate, updatedAt: serverTimestamp() }))
  await assertFails(deleteDoc(target))

  for (const database of [suite.visitor(), suite.user(), administrator]) {
    expect((await assertSucceeds(getDocFromServer(doc(database, 'settings/public')))).data()).toMatchObject({ catalogEnabled: true })
    await assertFails(getDocFromServer(doc(database, 'settings/privado')))
    await assertFails(getDocs(collection(database, 'settings')))
    await assertFails(setDoc(doc(database, 'settings/privado'), settings()))
  }
  for (const database of [suite.visitor(), suite.user()]) {
    const publicRef = doc(database, 'settings/public')
    await assertFails(updateDoc(publicRef, { catalogEnabled: false, updatedAt: serverTimestamp() }))
    await assertFails(deleteDoc(publicRef))
  }
})

it.each([
  ['credencial no nível raiz', { imageKitPrivateKey: 'ficticio' }],
  ['campo interno em redes sociais', { socialLinks: { token: 'ficticio' } }],
  ['URL ativa fora do esquema aceito', { mapUrl: 'javascript:alert(1)' }],
  ['seção com chave desconhecida', { sections: { admin: true } }],
  ['seção com tipo errado', { sections: { services: 'true' } }],
  ['catálogo com tipo errado', { catalogEnabled: 1 }],
  ['data fornecida pelo cliente', { updatedAt: fixtureDate }],
] as const)('rejeita %s em settings/public', async (_scenario, fields) => {
  await suite.seedAdmin()
  await assertFails(setDoc(doc(suite.admin(), 'settings/public'), { ...settings(), ...fields }))
})

it('publica contato e abre ou fecha o catálogo pelo serviço da US-009', async () => {
  await suite.seedAdmin()
  await suite.seed({ 'products/ficticio': storedContent(contents.products) })
  // O ambiente de regras expõe o SDK compat, aceito pelas operações modulares do Firebase.
  const admin = suite.admin() as unknown as Firestore
  const visitor = suite.visitor() as unknown as Firestore
  const product = doc(visitor, 'products/ficticio')
  await assertFails(getDocFromServer(product))
  const first = { phone: '(11) 2345-6789', catalogEnabled: true, hours: 'Segunda-feira: 08:00 às 18:00' }
  await assertSucceeds(saveSettings(first, null, admin))
  const created = await readSettings(true, visitor)
  expect(created).toMatchObject(first)
  await assertSucceeds(getDocFromServer(product))
  const next = { ...first, phone: '(11) 2345-6790', catalogEnabled: false }
  await assertFails(saveSettings(next, created, visitor))
  await assertSucceeds(saveSettings(next, created, admin))
  const updated = await readSettings(true, visitor)
  expect(updated).toMatchObject({ ...next, createdAt: created?.createdAt })
  await assertFails(getDocFromServer(product))
  await expect(saveSettings(first, created, admin)).rejects.toBeInstanceOf(SettingsConflict)
  expect(await readSettings(true, visitor)).toMatchObject(next)
})
