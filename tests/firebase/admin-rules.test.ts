import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDocFromServer, getDocs, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { expect, it } from 'vitest'
import { adminRecord, adminUid, contents, newContent, regularUid, rulesSuite } from './rules-fixtures'

const suite = rulesSuite()

it('autoriza somente metadados de imagens da demonstração do próprio administrador ativo', async () => {
  await suite.seedAdmin()
  const path = `imageDemos/${adminUid}/images/banners`
  const metadata = { url: 'https://ik.example/foto.webp', fileId: 'ficticio', width: 800, height: 450, alt: 'Foto fictícia' }
  const own = doc(suite.admin(), path)
  await assertSucceeds(setDoc(own, metadata))
  await assertFails(setDoc(own, { ...metadata, bytes: 'ficticio' }))
  await assertFails(setDoc(doc(suite.admin(), 'imageDemos/outro/images/banners'), metadata))
  await assertFails(getDocFromServer(doc(suite.visitor(), path)))
  await assertFails(setDoc(doc(suite.user(), path), metadata))
  await suite.seed({ [`admins/${adminUid}`]: { ...adminRecord, active: false } })
  await assertFails(deleteDoc(own))
})

it('permite buscar apenas o próprio registro, inclusive quando estiver ausente ou desativado', async () => {
  await suite.seed({ [`admins/${adminUid}`]: adminRecord, 'admins/desativado': { ...adminRecord, active: false } })

  expect((await assertSucceeds(getDocFromServer(doc(suite.admin(), 'admins', adminUid)))).data()).toMatchObject({ role: 'ADMIN', active: true })
  expect((await assertSucceeds(getDocFromServer(doc(suite.user('desativado'), 'admins/desativado')))).data()).toMatchObject({ active: false })
  expect((await assertSucceeds(getDocFromServer(doc(suite.user(), 'admins', regularUid)))).exists()).toBe(false)
  await assertFails(getDocFromServer(doc(suite.visitor(), 'admins', adminUid)))
  await assertFails(getDocFromServer(doc(suite.user(), 'admins', adminUid)))
  await assertFails(getDocFromServer(doc(suite.admin(), 'admins/desativado')))
})

it('bloqueia listagem, promoção, mudança de papel, reativação e exclusão pelo cliente', async () => {
  await suite.seed({ [`admins/${adminUid}`]: adminRecord, 'admins/desativado': { ...adminRecord, active: false } })
  const administrator = suite.admin()
  const revoked = suite.user('desativado')

  for (const database of [suite.visitor(), suite.user(), administrator, revoked]) {
    await assertFails(getDocs(collection(database, 'admins')))
  }
  await assertFails(setDoc(doc(suite.user(), 'admins', regularUid), adminRecord))
  await assertFails(setDoc(doc(administrator, 'admins/outro-uid'), adminRecord))
  await assertFails(updateDoc(doc(administrator, 'admins', adminUid), { role: 'OUTRO' }))
  await assertFails(updateDoc(doc(revoked, 'admins/desativado'), { active: true }))
  await assertFails(deleteDoc(doc(administrator, 'admins', adminUid)))
})

it.each([
  ['conta sem registro', null],
  ['papel incorreto', { ...adminRecord, role: 'EDITOR' }],
  ['status não booleano', { ...adminRecord, active: 'true' }],
  ['status ausente', { role: 'ADMIN' }],
] as const)('nega privilégios para %s', async (_profile, record) => {
  if (record) await suite.seed({ [`admins/${regularUid}`]: record })
  const database = suite.user()

  await assertFails(getDocs(collection(database, 'services')))
  await assertFails(setDoc(doc(database, 'services/ficticio'), newContent(contents.services)))
})

it('revoga privilégios na sessão já aberta assim que o registro é desativado', async () => {
  await suite.seedAdmin()
  const database = suite.admin()
  const draft = doc(database, 'services/ficticio')
  const batch = writeBatch(database)
  batch.set(draft, newContent(contents.services))
  batch.set(doc(database, 'serviceSlugs', contents.services.slug), { serviceId: draft.id })
  await assertSucceeds(batch.commit())
  await assertSucceeds(getDocFromServer(draft))
  await assertSucceeds(getDocs(collection(database, 'services')))

  await suite.seed({ [`admins/${adminUid}`]: { ...adminRecord, active: false } })

  await assertFails(getDocFromServer(draft))
  await assertFails(getDocs(collection(database, 'services')))
  await assertFails(setDoc(doc(database, 'services/outro'), newContent(contents.services)))
})

it('restringe o histórico ao administrador ativo e impede todas as escritas do cliente', async () => {
  const record = { action: 'CRIAR', actorUid: adminUid, targetPath: 'services/ficticio', createdAt: adminRecord.createdAt }
  await suite.seed({
    [`admins/${adminUid}`]: adminRecord,
    'admins/desativado': { ...adminRecord, active: false },
    'auditLogs/ficticio': record,
  })

  for (const database of [suite.visitor(), suite.user(), suite.user('desativado')]) {
    await assertFails(getDocFromServer(doc(database, 'auditLogs/ficticio')))
    await assertFails(getDocs(collection(database, 'auditLogs')))
  }
  const administrator = suite.admin()
  await assertSucceeds(getDocFromServer(doc(administrator, 'auditLogs/ficticio')))
  await assertSucceeds(getDocs(collection(administrator, 'auditLogs')))
  await assertFails(setDoc(doc(administrator, 'auditLogs/outro'), record))
  await assertFails(updateDoc(doc(administrator, 'auditLogs/ficticio'), { action: 'EDITAR' }))
  await assertFails(deleteDoc(doc(administrator, 'auditLogs/ficticio')))
})

it('nega coleções desconhecidas e subcoleções inclusive ao administrador', async () => {
  await suite.seed({
    [`admins/${adminUid}`]: adminRecord,
    'desconhecida/ficticio': { active: true },
    'services/ficticio/privado/registro': { active: true },
  })
  const database = suite.admin()
  for (const path of ['desconhecida', 'services/ficticio/privado']) {
    const privateDocument = doc(database, path, path === 'desconhecida' ? 'ficticio' : 'registro')
    await assertFails(getDocFromServer(privateDocument))
    await assertFails(getDocs(collection(database, path)))
    await assertFails(setDoc(privateDocument, { active: false }))
  }
})
